import { SetMetadata } from "@nestjs/common";
import type { UserRoleName } from "../generated/prisma/client.js";

export const ROUTE_ACTION = {
  ADMIN_CONTENT_ACCESS: "admin.content-access",
  ADMIN_ROLE_MANAGEMENT: "admin.role-management",
  ADMIN_AUDIT_READ: "admin.audit-read",
  LEARNER_ME_ACCESS: "learner.me-access",
} as const;

export type RouteAction = (typeof ROUTE_ACTION)[keyof typeof ROUTE_ACTION];

export const REQUIRED_ROLE: Readonly<Record<RouteAction, UserRoleName>> = {
  [ROUTE_ACTION.ADMIN_CONTENT_ACCESS]: "ADMIN",
  [ROUTE_ACTION.ADMIN_ROLE_MANAGEMENT]: "ADMIN",
  [ROUTE_ACTION.ADMIN_AUDIT_READ]: "ADMIN",
  [ROUTE_ACTION.LEARNER_ME_ACCESS]: "LEARNER",
};

export function effectivePermissions(
  roles: readonly UserRoleName[],
): RouteAction[] {
  return (Object.keys(REQUIRED_ROLE) as RouteAction[]).filter((action) =>
    roles.includes(REQUIRED_ROLE[action]),
  );
}

export const ROUTE_ACTION_KEY = "qrl:route-action";
export const PUBLIC_ROUTE_KEY = "qrl:public-route";

// Actions describe backend routes. They are not persisted or assignable roles.
export const requirePermission = (action: RouteAction) =>
  SetMetadata(ROUTE_ACTION_KEY, action);

export const PublicRoute = () => SetMetadata(PUBLIC_ROUTE_KEY, true);
