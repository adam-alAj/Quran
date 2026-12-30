import {
  Body,
  BadRequestException,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBearerAuth, ApiConsumes, ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../auth/current-user.decorator.js";
import type { AuthenticatedUser } from "../auth/auth.types.js";
import { requirePermission, ROUTE_ACTION } from "../auth/route-permissions.js";
import { AudioService, type UploadedAudio } from "./audio.service.js";
import {
  ApproveContentDto,
  AudioUploadDto,
  CreateContentItemDto,
  QuranSourceManifestDto,
  RejectContentDto,
  ReorderContentItemsDto,
  UpdateDraftVersionDto,
} from "./content.dto.js";
import { ContentService } from "./content.service.js";
import { ContentWorkflowService } from "./content-workflow.service.js";
import { QuranSourceImportService } from "./quran-source-import.service.js";

@Controller("admin")
@ApiTags("content administration")
@ApiBearerAuth()
export class ContentController {
  constructor(
    private readonly content: ContentService,
    private readonly workflow: ContentWorkflowService,
    private readonly quranImports: QuranSourceImportService,
    private readonly audio: AudioService,
  ) {}

  @Get("items")
  @requirePermission(ROUTE_ACTION.ADMIN_CONTENT_ACCESS)
  listItems(
    @Query("type") type?: string,
    @Query("parentId") parentId?: string,
    @Query("includeHidden") includeHidden?: string,
  ) {
    return this.content.list({
      ...(type ? { type } : {}),
      ...(parentId ? { parentId } : {}),
      ...(includeHidden === "false" ? { includeHidden: false } : {}),
    });
  }

  @Get("items/:itemId")
  @requirePermission(ROUTE_ACTION.ADMIN_CONTENT_ACCESS)
  getItem(@Param("itemId", ParseUUIDPipe) itemId: string) {
    return this.content.get(itemId);
  }

  @Get("items/:itemId/completeness")
  @requirePermission(ROUTE_ACTION.ADMIN_CONTENT_ACCESS)
  checkCompleteness(@Param("itemId", ParseUUIDPipe) itemId: string) {
    return this.content.completeness(itemId);
  }

  @Get("review-queue")
  @requirePermission(ROUTE_ACTION.ADMIN_CONTENT_ACCESS)
  reviewQueue() {
    return this.workflow.reviewQueue();
  }

  @Get("versions/:versionId")
  @requirePermission(ROUTE_ACTION.ADMIN_CONTENT_ACCESS)
  getVersionDetail(@Param("versionId", ParseUUIDPipe) versionId: string) {
    return this.workflow.versionDetail(versionId);
  }

  @Post("versions/:versionId/submit")
  @requirePermission(ROUTE_ACTION.ADMIN_CONTENT_ACCESS)
  submitVersion(
    @CurrentUser() user: AuthenticatedUser,
    @Param("versionId", ParseUUIDPipe) versionId: string,
  ) {
    return this.workflow.submit(user, versionId);
  }

  @Post("versions/:versionId/approve")
  @requirePermission(ROUTE_ACTION.ADMIN_CONTENT_ACCESS)
  approveVersion(
    @CurrentUser() user: AuthenticatedUser,
    @Param("versionId", ParseUUIDPipe) versionId: string,
    @Body() body: ApproveContentDto,
  ) {
    return this.workflow.approve(user, versionId, body);
  }

  @Post("versions/:versionId/reject")
  @requirePermission(ROUTE_ACTION.ADMIN_CONTENT_ACCESS)
  rejectVersion(
    @CurrentUser() user: AuthenticatedUser,
    @Param("versionId", ParseUUIDPipe) versionId: string,
    @Body() body: RejectContentDto,
  ) {
    return this.workflow.reject(user, versionId, body);
  }

  @Post("items")
  @requirePermission(ROUTE_ACTION.ADMIN_CONTENT_ACCESS)
  createItem(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: CreateContentItemDto,
  ) {
    return this.content.create(user, body);
  }

  @Post("items/reorder")
  @requirePermission(ROUTE_ACTION.ADMIN_CONTENT_ACCESS)
  reorder(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: ReorderContentItemsDto,
  ) {
    return this.content.reorder(user, body);
  }

  @Post("items/:itemId/versions")
  @requirePermission(ROUTE_ACTION.ADMIN_CONTENT_ACCESS)
  createDraftVersion(
    @CurrentUser() user: AuthenticatedUser,
    @Param("itemId", ParseUUIDPipe) itemId: string,
  ) {
    return this.content.createDraftVersion(user, itemId);
  }

  @Patch("versions/:versionId")
  @requirePermission(ROUTE_ACTION.ADMIN_CONTENT_ACCESS)
  updateDraftVersion(
    @CurrentUser() user: AuthenticatedUser,
    @Param("versionId", ParseUUIDPipe) versionId: string,
    @Body() body: UpdateDraftVersionDto,
  ) {
    return this.content.updateDraftVersion(user, versionId, body);
  }

  @Post("items/:itemId/temporary-hide")
  @requirePermission(ROUTE_ACTION.ADMIN_CONTENT_ACCESS)
  temporarilyHide(
    @CurrentUser() user: AuthenticatedUser,
    @Param("itemId", ParseUUIDPipe) itemId: string,
  ) {
    return this.content.temporarilyHide(user, itemId);
  }

  @Get("verses")
  @requirePermission(ROUTE_ACTION.ADMIN_CONTENT_ACCESS)
  listVerses(
    @Query("sourceId") sourceId?: string,
    @Query("surahNo") surahNo?: string,
  ) {
    const parsedSurah = surahNo === undefined ? undefined : Number(surahNo);
    if (
      parsedSurah !== undefined &&
      (!Number.isInteger(parsedSurah) || parsedSurah < 1 || parsedSurah > 114)
    ) {
      throw new BadRequestException(
        "surahNo must be an integer from 1 through 114.",
      );
    }
    return this.content.listVerses({
      ...(sourceId ? { sourceId } : {}),
      ...(parsedSurah ? { surahNo: parsedSurah } : {}),
    });
  }

  @Post("verses/import")
  @requirePermission(ROUTE_ACTION.ADMIN_CONTENT_ACCESS)
  importVerses(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: QuranSourceManifestDto,
  ) {
    return this.quranImports.import(user, body);
  }

  @Get("reciters")
  @requirePermission(ROUTE_ACTION.ADMIN_CONTENT_ACCESS)
  listReciters() {
    return this.content.list({ type: "RECITER" });
  }

  @Get("audio")
  @requirePermission(ROUTE_ACTION.ADMIN_CONTENT_ACCESS)
  listAudio() {
    return this.audio.list();
  }

  @Get("audio/:assetId/access")
  @requirePermission(ROUTE_ACTION.ADMIN_CONTENT_ACCESS)
  signedAudioUrl(@Param("assetId", ParseUUIDPipe) assetId: string) {
    return this.audio.signedReadUrl(assetId);
  }

  @Post("audio")
  @requirePermission(ROUTE_ACTION.ADMIN_CONTENT_ACCESS)
  @ApiConsumes("multipart/form-data")
  @UseInterceptors(
    FileInterceptor("file", { limits: { fileSize: 10_000_000 } }),
  )
  uploadAudio(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file: UploadedAudio | undefined,
    @Body() body: AudioUploadDto,
  ) {
    return this.audio.upload(user, {
      ...(file ? { file } : {}),
      reciterId: body.reciterId,
      source: body.source,
      rightsRef: body.rightsRef,
    });
  }
}
