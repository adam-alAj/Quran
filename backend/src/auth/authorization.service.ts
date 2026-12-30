import { ForbiddenException, Injectable } from "@nestjs/common";
import type { UserRoleName } from "../generated/prisma/client.js";
import { roleAllowsAction, type RouteAction } from "./access-policy.js";

@Injectable()
export class AuthorizationService {
  allows(roles: readonly UserRoleName[], action: RouteAction): boolean {
    return roles.some((role) => roleAllowsAction(role, action));
  }

  assertAllowed(roles: readonly UserRoleName[], action: RouteAction): void {
    if (!this.allows(roles, action)) {
      throw new ForbiddenException(
        "The current role cannot perform this action.",
      );
    }
  }
}

@Injectable()
export class OwnershipService {
  assertOwner(actorUserId: string, resourceOwnerId: string): void {
    if (actorUserId !== resourceOwnerId) {
      throw new ForbiddenException(
        "The resource does not belong to the current user.",
      );
    }
  }
}
