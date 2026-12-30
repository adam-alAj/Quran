import { Controller, Get, Param, ParseUUIDPipe, Post } from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";
import { CurrentUser } from "../auth/current-user.decorator.js";
import type { AuthenticatedUser } from "../auth/auth.types.js";
import { requirePermission, ROUTE_ACTION } from "../auth/route-permissions.js";
import { PublicationService } from "./publication.service.js";

@Controller("admin")
@ApiTags("content publication")
@ApiBearerAuth()
export class PublicationController {
  constructor(private readonly publication: PublicationService) {}

  @Get("publish-queue")
  @requirePermission(ROUTE_ACTION.ADMIN_CONTENT_ACCESS)
  @ApiOperation({ summary: "List approved versions ready for publication" })
  @ApiOkResponse({ description: "Approved content versions" })
  publishQueue() {
    return this.publication.publishQueue();
  }

  @Post("versions/:versionId/publish")
  @requirePermission(ROUTE_ACTION.ADMIN_CONTENT_ACCESS)
  @ApiOperation({ summary: "Publish an approved content version atomically" })
  @ApiCreatedResponse({ description: "Published content version" })
  publish(
    @CurrentUser() user: AuthenticatedUser,
    @Param("versionId", ParseUUIDPipe) versionId: string,
  ) {
    return this.publication.publish(user, versionId);
  }
}
