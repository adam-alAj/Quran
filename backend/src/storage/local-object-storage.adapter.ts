import {
  CreateBucketCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { Injectable, OnModuleDestroy } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { StorageAdapter, PutObjectInput } from "./storage.port.js";

@Injectable()
export class LocalObjectStorageAdapter
  implements StorageAdapter, OnModuleDestroy
{
  private readonly client: S3Client;
  private readonly bucket: string;
  private bucketReady?: Promise<void>;

  constructor(config: ConfigService) {
    this.bucket = config.getOrThrow<string>("MINIO_BUCKET");
    this.client = new S3Client({
      endpoint: config.getOrThrow<string>("MINIO_ENDPOINT"),
      region: config.getOrThrow<string>("MINIO_REGION"),
      forcePathStyle: true,
      credentials: {
        accessKeyId: config.getOrThrow<string>("MINIO_ACCESS_KEY"),
        secretAccessKey: config.getOrThrow<string>("MINIO_SECRET_KEY"),
      },
    });
  }

  async put(input: PutObjectInput): Promise<void> {
    const key = this.validateKey(input.key);
    await this.ensureBucket();
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: input.body,
        ContentType: input.contentType,
      }),
    );
  }

  async get(key: string): Promise<Uint8Array> {
    await this.ensureBucket();
    const result = await this.client.send(
      new GetObjectCommand({ Bucket: this.bucket, Key: this.validateKey(key) }),
    );
    if (!result.Body) throw new Error("Storage returned an empty object body.");
    return result.Body.transformToByteArray();
  }

  async remove(key: string): Promise<void> {
    await this.ensureBucket();
    await this.client.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: this.validateKey(key),
      }),
    );
  }

  async createSignedReadUrl(key: string, ttlSeconds = 300): Promise<string> {
    const expiresIn = Math.max(1, Math.min(Math.trunc(ttlSeconds), 900));
    await this.ensureBucket();
    return getSignedUrl(
      this.client,
      new GetObjectCommand({ Bucket: this.bucket, Key: this.validateKey(key) }),
      { expiresIn },
    );
  }

  async onModuleDestroy(): Promise<void> {
    this.client.destroy();
  }

  private validateKey(key: string): string {
    if (
      !key ||
      key.startsWith("/") ||
      key.includes("\\") ||
      key.split("/").some((segment) => segment === ".." || segment === ".") ||
      !/^[A-Za-z0-9._/-]+$/.test(key)
    ) {
      throw new Error("Invalid storage object key.");
    }
    return key;
  }

  private ensureBucket(): Promise<void> {
    this.bucketReady ??= this.createBucketIfMissing();
    return this.bucketReady;
  }

  private async createBucketIfMissing(): Promise<void> {
    try {
      await this.client.send(new HeadBucketCommand({ Bucket: this.bucket }));
    } catch (error) {
      const name = error instanceof Error ? error.name : "";
      if (name !== "NotFound" && name !== "NoSuchBucket") throw error;
      await this.client.send(new CreateBucketCommand({ Bucket: this.bucket }));
    }
  }
}
