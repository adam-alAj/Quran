import { describe, expect, it } from "vitest";
import {
  AuthorizationService,
  OwnershipService,
} from "./authorization.service.js";
import {
  ACTION_ALLOWED_ROLES,
  APPLICATION_ROLES,
  ROUTE_ACTIONS,
  type RouteAction,
} from "./access-policy.js";

describe("AuthorizationService", () => {
  const authorization = new AuthorizationService();

  it("generates every role/action allow and deny case from the D-17 matrix", () => {
    for (const action of Object.values(ROUTE_ACTIONS) as RouteAction[]) {
      for (const role of APPLICATION_ROLES) {
        const expected = ACTION_ALLOWED_ROLES[action].includes(role);
        expect(authorization.allows([role], action)).toBe(expected);
        if (expected) {
          expect(() =>
            authorization.assertAllowed([role], action),
          ).not.toThrow();
        } else {
          expect(() => authorization.assertAllowed([role], action)).toThrow();
        }
      }
    }
  });

  it("denies a request with no roles", () => {
    expect(authorization.allows([], ROUTE_ACTIONS.ADMIN_AUDIT_READ)).toBe(
      false,
    );
    expect(authorization.allows([], ROUTE_ACTIONS.LEARNER_ME_ACCESS)).toBe(
      false,
    );
  });
});

describe("OwnershipService", () => {
  const ownership = new OwnershipService();
  it("rejects access to another user's resource", () => {
    expect(() => ownership.assertOwner("user-a", "user-b")).toThrow();
  });
});
