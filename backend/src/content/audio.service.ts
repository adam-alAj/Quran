import { createHash, randomUUID } from "node:crypto";
import {
  BadRequestException,
  Injectable,
  NotFoundException,
  PayloadTooLargeException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { DatabaseService } from "../database/database.service.js";
import {
  STORAGE_ADAPTER,
  type StorageAdapter,
} from "../storage/storage.port.js";
import { Inject } from "@nestjs/common";
import type { AuthenticatedUser } from "../auth/auth.types.js";

const MAX_ASSET_BYTES = 10_000_000;

export type UploadedAudio = {
  buffer: Buffer;
  mimetype: string;
  size: number;
  originalname: string;
};

@Injectable()
export class AudioService {
  constructor(
    private readonly database: DatabaseService,
    @Inject(STORAGE_ADAPTER) private readonly storage: StorageAdapter,
  ) {}

  async list() {
    return this.database.client.audioAsset.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { reciter: { include: { contentItem: true } } },
    });
  }

  async upload(
    user: AuthenticatedUser,
    input: {
      file?: UploadedAudio;
      reciterId?: string;
      source?: string;
      rightsRef?: string;
    },
  ) {
    const file = input.file;
    if (!file) throw new BadRequestException("An M4A audio file is required.");
    if (file.size > MAX_ASSET_BYTES) {
      throw new PayloadTooLargeException(
        "Audio asset exceeds the 10 MB limit.",
      );
    }
    if (!file.size || file.size !== file.buffer.length) {
      throw new BadRequestException("Audio file size is invalid.");
    }
    if (
      file.mimetype !== "audio/mp4" ||
      !file.originalname.toLowerCase().endsWith(".m4a")
    ) {
      throw new BadRequestException(
        "Audio must be an M4A file with audio/mp4 MIME type.",
      );
    }
    const metadata = inspectM4a(file.buffer);
    if (!metadata) {
      throw new BadRequestException(
        "The uploaded file is not a valid M4A audio container.",
      );
    }
    const source = input.source?.trim();
    const rightsRef = input.rightsRef?.trim();
    if (!input.reciterId || !source || !rightsRef) {
      throw new BadRequestException(
        "Reciter, recording source and rights reference are required.",
      );
    }
    const reciter = await this.database.client.reciter.findUnique({
      where: { id: input.reciterId },
      include: { contentItem: { select: { type: true } } },
    });
    if (!reciter) throw new NotFoundException("Reciter draft was not found.");
    if (reciter.contentItem.type !== "RECITER") {
      throw new BadRequestException("The selected item is not a reciter.");
    }

    const id = randomUUID();
    const objectKey = `audio/${id}.m4a`;
    const sha256 = createHash("sha256").update(file.buffer).digest("hex");
    try {
      await this.storage.put({
        key: objectKey,
        body: file.buffer,
        contentType: "audio/mp4",
      });
    } catch {
      throw new ServiceUnavailableException(
        "Private audio storage is unavailable.",
      );
    }
    try {
      return await this.database.client.$transaction(async (tx) => {
        const asset = await tx.audioAsset.create({
          data: {
            id,
            reciterId: reciter.id,
            objectKey,
            sha256,
            bytes: file.size,
            durationMs: metadata.durationMs,
            mime: "audio/mp4",
            provenanceType: "HUMAN_RECORDING",
            source,
            rightsRef,
          },
        });
        await tx.auditLog.create({
          data: {
            actorId: user.userId,
            action: "content.audio.uploaded",
            entityType: "audio_asset",
            entityId: id,
            data: {
              reciterId: reciter.id,
              bytes: file.size,
              durationMs: metadata.durationMs,
              sha256,
              mime: "audio/mp4",
              provenanceType: "HUMAN_RECORDING",
            },
          },
        });
        return asset;
      });
    } catch (error) {
      await this.storage.remove(objectKey).catch(() => undefined);
      throw error;
    }
  }

  async signedReadUrl(assetId: string) {
    const asset = await this.database.client.audioAsset.findUnique({
      where: { id: assetId },
    });
    if (!asset || asset.withdrawnAt) {
      throw new NotFoundException("Audio asset was not found.");
    }
    const url = await this.storage.createSignedReadUrl(asset.objectKey, 300);
    return {
      id: asset.id,
      url,
      sha256: asset.sha256,
      bytes: asset.bytes,
      durationMs: asset.durationMs,
      mime: asset.mime,
      downloadable: asset.downloadable,
    };
  }
}

type Mp4Box = { type: string; start: number; dataStart: number; end: number };

function inspectM4a(buffer: Buffer): { durationMs: number } | null {
  const top = readBoxes(buffer, 0, buffer.length);
  if (!top.some((box) => box.type === "ftyp")) return null;
  const moov = top.find((box) => box.type === "moov");
  if (!moov) return null;
  const movieBoxes = readBoxes(buffer, moov.dataStart, moov.end);
  const header = movieBoxes.find((box) => box.type === "mvhd");
  if (!header) return null;
  const version = buffer[header.dataStart];
  const timescaleOffset = header.dataStart + (version === 1 ? 20 : 12);
  const durationOffset = header.dataStart + (version === 1 ? 24 : 16);
  if (durationOffset + (version === 1 ? 8 : 4) > header.end) return null;
  const timescale = buffer.readUInt32BE(timescaleOffset);
  const duration =
    version === 1
      ? Number(buffer.readBigUInt64BE(durationOffset))
      : buffer.readUInt32BE(durationOffset);
  if (!timescale || !duration) return null;

  for (const track of movieBoxes.filter((box) => box.type === "trak")) {
    const trackBoxes = readBoxes(buffer, track.dataStart, track.end);
    const mdia = trackBoxes.find((box) => box.type === "mdia");
    if (!mdia) continue;
    const mediaBoxes = readBoxes(buffer, mdia.dataStart, mdia.end);
    const handler = mediaBoxes.find((box) => box.type === "hdlr");
    if (
      !handler ||
      buffer.toString(
        "ascii",
        handler.dataStart + 8,
        handler.dataStart + 12,
      ) !== "soun"
    )
      continue;
    const minf = mediaBoxes.find((box) => box.type === "minf");
    if (!minf) continue;
    const minfBoxes = readBoxes(buffer, minf.dataStart, minf.end);
    const stbl = minfBoxes.find((box) => box.type === "stbl");
    if (!stbl) continue;
    const stblBoxes = readBoxes(buffer, stbl.dataStart, stbl.end);
    const stsd = stblBoxes.find((box) => box.type === "stsd");
    if (!stsd || stsd.dataStart + 8 > stsd.end) continue;
    const entries = readBoxes(buffer, stsd.dataStart + 8, stsd.end);
    const audioEntry = entries.find((box) => box.type === "mp4a");
    if (!audioEntry || audioEntry.dataStart + 28 > audioEntry.end) continue;
    const channels = buffer.readUInt16BE(audioEntry.dataStart + 16);
    const sampleBoxes = readBoxes(
      buffer,
      audioEntry.dataStart + 28,
      audioEntry.end,
    );
    const esds = sampleBoxes.find((box) => box.type === "esds");
    if (!esds || channels !== 1) continue;
    const descriptors = parseDescriptors(buffer, esds.dataStart + 4, esds.end);
    const es = descriptors.find((descriptor) => descriptor.tag === 0x03);
    if (!es || es.dataStart + 3 > es.end) continue;
    const flags = buffer[es.dataStart + 2];
    if (flags === undefined) continue;
    let childOffset = es.dataStart + 3;
    if (flags & 0x80) childOffset += 2;
    if (flags & 0x40) {
      if (childOffset >= es.end) continue;
      const urlLength = buffer[childOffset];
      if (urlLength === undefined) continue;
      childOffset += 1 + urlLength;
    }
    if (flags & 0x20) childOffset += 2;
    const esChildren = parseDescriptors(buffer, childOffset, es.end);
    const decoder = esChildren.find((descriptor) => descriptor.tag === 0x04);
    if (!decoder || decoder.dataStart + 13 > decoder.end) continue;
    const avgBitrate = buffer.readUInt32BE(decoder.dataStart + 9);
    const decoderChildren = parseDescriptors(
      buffer,
      decoder.dataStart + 13,
      decoder.end,
    );
    const specific = decoderChildren.find(
      (descriptor) => descriptor.tag === 0x05,
    );
    if (!specific || specific.dataStart >= specific.end) continue;
    const audioConfig = buffer[specific.dataStart];
    if (audioConfig === undefined) continue;
    const audioObjectType = audioConfig >> 3;
    if (audioObjectType !== 2 || avgBitrate < 120_000 || avgBitrate > 136_000)
      continue;
    return { durationMs: Math.round((duration / timescale) * 1000) };
  }
  return null;
}

type Descriptor = { tag: number; dataStart: number; end: number };

function parseDescriptors(
  buffer: Buffer,
  start: number,
  end: number,
): Descriptor[] {
  const descriptors: Descriptor[] = [];
  let offset = start;
  while (offset + 2 <= end) {
    const tag = buffer[offset];
    if (tag === undefined) return descriptors;
    offset += 1;
    let length = 0;
    let count = 0;
    let byte: number;
    do {
      if (offset >= end || count++ >= 4) return descriptors;
      const nextByte = buffer[offset];
      if (nextByte === undefined) return descriptors;
      byte = nextByte;
      offset += 1;
      length = (length << 7) | (byte & 0x7f);
    } while (byte & 0x80);
    const dataStart = offset;
    const descriptorEnd = dataStart + length;
    if (descriptorEnd > end) return descriptors;
    descriptors.push({ tag, dataStart, end: descriptorEnd });
    offset = descriptorEnd;
  }
  return descriptors;
}

function readBoxes(buffer: Buffer, start: number, end: number): Mp4Box[] {
  const boxes: Mp4Box[] = [];
  let offset = start;
  while (offset + 8 <= end) {
    let size = buffer.readUInt32BE(offset);
    const type = buffer.toString("ascii", offset + 4, offset + 8);
    let header = 8;
    if (size === 1) {
      if (offset + 16 > end) break;
      const large = buffer.readBigUInt64BE(offset + 8);
      if (large > BigInt(Number.MAX_SAFE_INTEGER)) break;
      size = Number(large);
      header = 16;
    } else if (size === 0) {
      size = end - offset;
    }
    if (size < header || offset + size > end) break;
    boxes.push({
      type,
      start: offset,
      dataStart: offset + header,
      end: offset + size,
    });
    offset += size;
  }
  return boxes;
}
