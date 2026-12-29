import { Controller, Get } from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { CurrentUser } from "../auth/current-user.decorator.js";
import type { AuthenticatedUser } from "../auth/auth.types.js";
import {
  effectivePermissions,
  requirePermission,
  ROUTE_ACTION,
} from "../auth/route-permissions.js";

@Controller("admin")
@ApiTags("administration")
@ApiBearerAuth()
export class AdminSessionController {
  @Get("session")
  @requirePermission(ROUTE_ACTION.ADMIN_CONTENT_ACCESS)
  @ApiOperation({ summary: "Read the current administrator session" })
  @ApiOkResponse({
    schema: {
      type: "object",
      required: ["userId", "roles", "permissions"],
      properties: {
        userId: { type: "string", format: "uuid" },
        roles: { type: "array", items: { type: "string", enum: ["ADMIN"] } },
        permissions: { type: "array", items: { type: "string" } },
      },
    },
  })
  @ApiUnauthorizedResponse({ description: "Authentication is required" })
  @ApiForbiddenResponse({ description: "ADMIN role is required" })
  current(@CurrentUser() user: AuthenticatedUser) {
    return {
      userId: user.userId,
      roles: user.roles,
      permissions: effectivePermissions(user.roles),
    };
  }
}
