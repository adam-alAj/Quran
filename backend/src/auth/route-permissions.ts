import { SetMetadata } from "@nestjs/common";
import type { UserRoleName } from "../generated/prisma/client.js";
import {
  actionsForRole,
  isApplicationRole,
  ROUTE_ACTIONS,
  type RouteAction,
} from "./access-policy.js";

export { ROUTE_ACTIONS as ROUTE_ACTION, type RouteAction };

export function effectivePermissions(
  roles: readonly UserRoleName[],
): RouteAction[] {
  const allowed = new Set<RouteAction>();
  for (const role of roles) {
    for (const action of actionsForRole(role)) allowed.add(action);
  }
  return [...allowed];
}

export function assertApplicationRole(value: unknown): UserRoleName {
  if (!isApplicationRole(value)) {
    throw new Error("Only ADMIN and LEARNER are application roles.");
  }
  return value;
}

export const ROUTE_ACTION_KEY = "qrl:route-action";
export const PUBLIC_ROUTE_KEY = "qrl:public-route";

// Actions describe backend routes. They are not persisted or assignable roles.
export const requirePermission = (action: RouteAction) =>
  SetMetadata(ROUTE_ACTION_KEY, action);

export const PublicRoute = () => SetMetadata(PUBLIC_ROUTE_KEY, true);
