import { describe, expect, it } from "vitest";
import { UserRoleName } from "../generated/prisma/client.js";
import {
  ACTION_ALLOWED_ROLES,
  actionsForRole,
  APPLICATION_ROLES,
  isApplicationRole,
  ROUTE_ACTIONS,
  roleAllowsAction,
  type RouteAction,
} from "./access-policy.js";

const expectedMatrix: Record<
  (typeof APPLICATION_ROLES)[number],
  Record<RouteAction, boolean>
> = {
  ADMIN: {
    [ROUTE_ACTIONS.ADMIN_CONTENT_ACCESS]: true,
    [ROUTE_ACTIONS.ADMIN_ROLE_MANAGEMENT]: true,
    [ROUTE_ACTIONS.ADMIN_AUDIT_READ]: true,
    [ROUTE_ACTIONS.LEARNER_ME_ACCESS]: false,
    [ROUTE_ACTIONS.LEARNER_CATALOG_ACCESS]: false,
  },
  LEARNER: {
    [ROUTE_ACTIONS.ADMIN_CONTENT_ACCESS]: false,
    [ROUTE_ACTIONS.ADMIN_ROLE_MANAGEMENT]: false,
    [ROUTE_ACTIONS.ADMIN_AUDIT_READ]: false,
    [ROUTE_ACTIONS.LEARNER_ME_ACCESS]: true,
    [ROUTE_ACTIONS.LEARNER_CATALOG_ACCESS]: true,
  },
};

describe("D-17 access policy", () => {
  it("defines exactly the two approved roles", () => {
    expect(APPLICATION_ROLES).toEqual(["ADMIN", "LEARNER"]);
    expect(new Set(APPLICATION_ROLES).size).toBe(2);
    expect(Object.values(UserRoleName).sort()).toEqual(["ADMIN", "LEARNER"]);
    expect(isApplicationRole("ADMIN")).toBe(true);
    expect(isApplicationRole("LEARNER")).toBe(true);
    expect(isApplicationRole("REVIEWER")).toBe(false);
    expect(isApplicationRole("")).toBe(false);
  });

  it("generates the complete role/action authorization matrix", () => {
    const actions = Object.values(ROUTE_ACTIONS);
    expect(Object.keys(ACTION_ALLOWED_ROLES).sort()).toEqual(
      [...actions].sort(),
    );
    for (const action of actions) {
      for (const role of APPLICATION_ROLES) {
        expect(roleAllowsAction(role, action)).toBe(
          expectedMatrix[role][action],
        );
        expect(ACTION_ALLOWED_ROLES[action].includes(role)).toBe(
          expectedMatrix[role][action],
        );
      }
      expect(ACTION_ALLOWED_ROLES[action].length).toBeGreaterThan(0);
      expect(
        ACTION_ALLOWED_ROLES[action].every((role) =>
          APPLICATION_ROLES.includes(role),
        ),
      ).toBe(true);
    }
  });

  it("derives effective actions from the same matrix", () => {
    for (const role of APPLICATION_ROLES) {
      const generated = actionsForRole(role);
      const expected = Object.values(ROUTE_ACTIONS).filter(
        (action) => expectedMatrix[role][action],
      );
      expect(generated.sort()).toEqual(expected.sort());
    }
  });
});
