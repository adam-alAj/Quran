import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Put,
  Query,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";
import { CurrentUser } from "../auth/current-user.decorator.js";
import type { AuthenticatedUser } from "../auth/auth.types.js";
import { isApplicationRole } from "../auth/access-policy.js";
import { requirePermission, ROUTE_ACTION } from "../auth/route-permissions.js";
import {
  ListAdminUsersQueryDto,
  SetUserRoleDto,
  SetUserStatusDto,
} from "./admin-users.dto.js";
import { AdminUsersService } from "./admin-users.service.js";
import { RoleAssignmentService } from "./role-assignment.service.js";

@Controller("admin/users")
@ApiTags("administration")
@ApiBearerAuth()
export class AdminUsersController {
  constructor(
    private readonly users: AdminUsersService,
    private readonly roles: RoleAssignmentService,
  ) {}

  @Get()
  @requirePermission(ROUTE_ACTION.ADMIN_ROLE_MANAGEMENT)
  @ApiOperation({ summary: "Find accounts and their current role" })
  @ApiOkResponse({ description: "Cursor-paginated account list" })
  list(@Query() query: ListAdminUsersQueryDto) {
    return this.users.list(query);
  }

  @Get(":userId")
  @requirePermission(ROUTE_ACTION.ADMIN_ROLE_MANAGEMENT)
  @ApiOperation({ summary: "Read one account and its current role" })
  @ApiOkResponse({ description: "Account summary" })
  get(@Param("userId", ParseUUIDPipe) userId: string) {
    return this.users.get(userId);
  }

  @Put(":userId/roles")
  @requirePermission(ROUTE_ACTION.ADMIN_ROLE_MANAGEMENT)
  @ApiOperation({
    summary: "Set the single ADMIN or LEARNER role of an account",
  })
  @ApiOkResponse({ description: "Updated account summary" })
  async setRole(
    @CurrentUser() actor: AuthenticatedUser,
    @Param("userId", ParseUUIDPipe) userId: string,
    @Body() body: SetUserRoleDto,
  ) {
    await this.roles.setRole({
      actorId: actor.userId,
      userId,
      role: body.role,
    });
    return this.users.get(userId);
  }

  @Delete(":userId/roles/:role")
  @requirePermission(ROUTE_ACTION.ADMIN_ROLE_MANAGEMENT)
  @HttpCode(204)
  @ApiOperation({ summary: "Revoke an ADMIN or LEARNER role from an account" })
  @ApiNoContentResponse({ description: "Role revoked" })
  async removeRole(
    @CurrentUser() actor: AuthenticatedUser,
    @Param("userId", ParseUUIDPipe) userId: string,
    @Param("role") role: string,
  ): Promise<void> {
    if (!isApplicationRole(role)) {
      throw new BadRequestException({
        code: "VALIDATION_FAILED",
        message: "Role must be ADMIN or LEARNER.",
        fields: { role: ["Role must be ADMIN or LEARNER."] },
      });
    }
    await this.roles.assign({
      actorId: actor.userId,
      userId,
      role,
      operation: "remove",
    });
  }

  @Patch(":userId/status")
  @requirePermission(ROUTE_ACTION.ADMIN_ROLE_MANAGEMENT)
  @ApiOperation({ summary: "Activate or deactivate an account" })
  @ApiOkResponse({ description: "Updated account summary" })
  async setStatus(
    @CurrentUser() actor: AuthenticatedUser,
    @Param("userId", ParseUUIDPipe) userId: string,
    @Body() body: SetUserStatusDto,
  ) {
    await this.roles.setStatus({
      actorId: actor.userId,
      userId,
      status: body.status,
    });
    return this.users.get(userId);
  }
}
