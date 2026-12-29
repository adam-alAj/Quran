import { Body, Controller, Get, Patch } from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";
import { CurrentUser } from "../auth/current-user.decorator.js";
import type { AuthenticatedUser } from "../auth/auth.types.js";
import { requirePermission, ROUTE_ACTION } from "../auth/route-permissions.js";
import { PatchPreferencesDto, PatchProfileDto } from "./profile.dto.js";
import { UserProfileService } from "./user-profile.service.js";

@Controller("me")
@ApiTags("learner profile and preferences")
@ApiBearerAuth()
export class UsersController {
  constructor(private readonly profiles: UserProfileService) {}

  @Get("profile")
  @requirePermission(ROUTE_ACTION.LEARNER_ME_ACCESS)
  @ApiOperation({ summary: "Read the authenticated learner profile" })
  @ApiOkResponse({
    schema: {
      type: "object",
      required: ["email", "displayName"],
      properties: {
        email: { type: "string", format: "email", readOnly: true },
        displayName: { type: "string", nullable: true, maxLength: 120 },
      },
    },
  })
  getProfile(@CurrentUser() user: AuthenticatedUser) {
    return this.profiles.getProfile(user.userId);
  }

  @Patch("profile")
  @requirePermission(ROUTE_ACTION.LEARNER_ME_ACCESS)
  @ApiOperation({ summary: "Update the optional display name" })
  @ApiOkResponse({ description: "Updated learner profile" })
  patchProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: PatchProfileDto,
  ) {
    return this.profiles.patchProfile(user.userId, body.displayName);
  }

  @Get("preferences")
  @requirePermission(ROUTE_ACTION.LEARNER_ME_ACCESS)
  @ApiOperation({ summary: "Read supported learning preferences" })
  @ApiOkResponse({
    schema: {
      type: "object",
      required: ["preferences"],
      properties: {
        preferences: { type: "array", items: { type: "object" } },
      },
    },
  })
  getPreferences(@CurrentUser() user: AuthenticatedUser) {
    return this.profiles.getPreferences(user.userId);
  }

  @Patch("preferences")
  @requirePermission(ROUTE_ACTION.LEARNER_ME_ACCESS)
  @ApiOperation({ summary: "Update supported learning preferences" })
  @ApiOkResponse({ description: "Updated preference values" })
  patchPreferences(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: PatchPreferencesDto,
  ) {
    return this.profiles.patchPreferences(user.userId, body.preferences);
  }
}
