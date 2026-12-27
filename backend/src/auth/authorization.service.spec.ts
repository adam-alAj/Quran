import { describe, expect, it } from "vitest";
import {
  AuthorizationService,
  OwnershipService,
} from "./authorization.service.js";
import { ROUTE_ACTION } from "./route-permissions.js";

describe("AuthorizationService", () => {
  const authorization = new AuthorizationService();

  it("allows exactly the role mapped to each route action", () => {
    expect(
      authorization.allows(["ADMIN"], ROUTE_ACTION.ADMIN_ROLE_MANAGEMENT),
    ).toBe(true);
    expect(
      authorization.allows(["LEARNER"], ROUTE_ACTION.ADMIN_ROLE_MANAGEMENT),
    ).toBe(false);
    expect(
      authorization.allows(["LEARNER"], ROUTE_ACTION.LEARNER_ME_ACCESS),
    ).toBe(true);
    expect(
      authorization.allows(["ADMIN"], ROUTE_ACTION.LEARNER_ME_ACCESS),
    ).toBe(false);
    expect(authorization.allows([], ROUTE_ACTION.ADMIN_AUDIT_READ)).toBe(false);
  });
});

describe("OwnershipService", () => {
  const ownership = new OwnershipService();
  it("rejects access to another user's resource", () => {
    expect(() => ownership.assertOwner("user-a", "user-b")).toThrow();
  });
});
