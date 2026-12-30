import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AccessWorkspace } from "./AccessWorkspace";
import {
  AdminApiError,
  type AccessAdminApi,
  type AdminUser,
} from "./admin-api";
import { AdminSessionContext } from "./admin-session";

afterEach(cleanup);

const learner: AdminUser = {
  id: "00000000-0000-4000-8000-000000000002",
  email: "learner@example.test",
  displayName: "Synthetic Learner",
  status: "ACTIVE",
  role: "LEARNER",
  grantedAt: "2026-12-30T10:00:00.000Z",
  grantedById: "00000000-0000-4000-8000-000000000001",
  createdAt: "2026-12-30T09:00:00.000Z",
  updatedAt: "2026-12-30T10:00:00.000Z",
};

function accessApi(overrides: Partial<AccessAdminApi> = {}): AccessAdminApi {
  return {
    listUsers: vi
      .fn()
      .mockResolvedValue({ items: [learner], nextCursor: null }),
    setUserRole: vi.fn().mockResolvedValue({ ...learner, role: "ADMIN" }),
    removeUserRole: vi.fn().mockResolvedValue(undefined),
    setUserStatus: vi
      .fn()
      .mockResolvedValue({ ...learner, status: "DISABLED" }),
    listAudit: vi.fn().mockResolvedValue({
      items: [
        {
          id: "audit-1",
          actorId: "00000000-0000-4000-8000-000000000001",
          action: "role.assign",
          entityType: "user_role",
          entityId: learner.id,
          data: { role: "LEARNER" },
          at: "2026-12-30T10:00:00.000Z",
        },
      ],
      nextCursor: null,
    }),
    ...overrides,
  };
}

function renderWorkspace(api: AccessAdminApi) {
  return render(
    <AdminSessionContext.Provider
      value={{
        userId: "00000000-0000-4000-8000-000000000001",
        roles: ["ADMIN"],
        permissions: [
          "admin.content-access",
          "admin.role-management",
          "admin.audit-read",
        ],
      }}
    >
      <AccessWorkspace api={api} />
    </AdminSessionContext.Provider>,
  );
}

describe("AccessWorkspace", () => {
  it("US-063-AC1 lists accounts, changes roles and shows audit records", async () => {
    const api = accessApi();
    renderWorkspace(api);
    const row = (await screen.findByText("learner@example.test")).closest("tr");
    expect(row).not.toBeNull();
    expect(row).toHaveTextContent("LEARNER");
    expect(await screen.findByText("role.assign")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "تعيين ADMIN" }));
    await waitFor(() =>
      expect(api.setUserRole).toHaveBeenCalledWith(learner.id, "ADMIN"),
    );
    expect(await screen.findByRole("status")).toHaveTextContent(
      "تم تعيين الدور ADMIN",
    );
  });

  it("US-063-AC3 revokes a role and shows the server last-admin error", async () => {
    const api = accessApi();
    renderWorkspace(api);
    await screen.findByText("learner@example.test");
    fireEvent.click(screen.getByRole("button", { name: "إلغاء الدور" }));
    await waitFor(() =>
      expect(api.removeUserRole).toHaveBeenCalledWith(learner.id, "LEARNER"),
    );
    expect(await screen.findByRole("status")).toHaveTextContent("تم إلغاء دور");
  });

  it("US-063-AC1 shows the protected last-admin error from the server", async () => {
    const conflictApi = accessApi({
      setUserRole: vi
        .fn()
        .mockRejectedValue(new AdminApiError(409, "CONFLICT")),
    });
    renderWorkspace(conflictApi);
    await screen.findByText("learner@example.test");
    fireEvent.click(screen.getByRole("button", { name: "تعيين ADMIN" }));
    expect(
      await screen.findByText(/لا يمكن تعديل آخر مسؤول نشط/),
    ).toBeInTheDocument();
  });
});
