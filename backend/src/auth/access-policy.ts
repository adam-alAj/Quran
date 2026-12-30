import type { UserRoleName } from "../generated/prisma/client.js";

// D-17: the application has exactly these two roles. Route actions describe
// operations; they are never persisted or assignable as separate groups.
export const APPLICATION_ROLES = [
  "ADMIN",
  "LEARNER",
] as const satisfies readonly UserRoleName[];

export type ApplicationRole = (typeof APPLICATION_ROLES)[number];

export const ROUTE_ACTIONS = {
  ADMIN_CONTENT_ACCESS: "admin.content-access",
  ADMIN_ROLE_MANAGEMENT: "admin.role-management",
  ADMIN_AUDIT_READ: "admin.audit-read",
  LEARNER_ME_ACCESS: "learner.me-access",
  LEARNER_CATALOG_ACCESS: "learner.catalog-access",
} as const;

export type RouteAction = (typeof ROUTE_ACTIONS)[keyof typeof ROUTE_ACTIONS];

export const ACTION_ALLOWED_ROLES: Readonly<
  Record<RouteAction, readonly ApplicationRole[]>
> = {
  [ROUTE_ACTIONS.ADMIN_CONTENT_ACCESS]: ["ADMIN"],
  [ROUTE_ACTIONS.ADMIN_ROLE_MANAGEMENT]: ["ADMIN"],
  [ROUTE_ACTIONS.ADMIN_AUDIT_READ]: ["ADMIN"],
  [ROUTE_ACTIONS.LEARNER_ME_ACCESS]: ["LEARNER"],
  [ROUTE_ACTIONS.LEARNER_CATALOG_ACCESS]: ["LEARNER"],
};

export function isApplicationRole(value: unknown): value is ApplicationRole {
  return (
    typeof value === "string" &&
    (APPLICATION_ROLES as readonly string[]).includes(value)
  );
}

export function roleAllowsAction(
  role: UserRoleName,
  action: RouteAction,
): boolean {
  return ACTION_ALLOWED_ROLES[action].some(
    (allowed) => allowed === (role as ApplicationRole),
  );
}

export function allowedRolesFor(action: RouteAction): ApplicationRole[] {
  return [...ACTION_ALLOWED_ROLES[action]];
}

export function actionsForRole(role: UserRoleName): RouteAction[] {
  return (Object.values(ROUTE_ACTIONS) as RouteAction[]).filter((action) =>
    roleAllowsAction(role, action),
  );
}
