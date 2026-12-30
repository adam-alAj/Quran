import { useCallback, useEffect, useState } from "react";
import { AdminApiError } from "./admin-api";
import type {
  AccessAdminApi,
  AdminUser,
  ApplicationRole,
  AuditEntry,
} from "./admin-api";
import { useCan } from "./admin-session";

type Props = { api: AccessAdminApi };

export function AccessWorkspace({ api }: Props) {
  const canManageRoles = useCan("admin.role-management");
  const canReadAudit = useCan("admin.audit-read");
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState("");
  const [userCursor, setUserCursor] = useState<string | null>(null);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersFailure, setUsersFailure] = useState("");
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [auditAction, setAuditAction] = useState("");
  const [auditActorId, setAuditActorId] = useState("");
  const [auditCursor, setAuditCursor] = useState<string | null>(null);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditFailure, setAuditFailure] = useState("");
  const [busyUserId, setBusyUserId] = useState("");
  const [message, setMessage] = useState("");
  const [failure, setFailure] = useState("");

  const loadUsers = useCallback(
    async (
      options: { append?: boolean; cursor?: string; query?: string } = {},
    ) => {
      setUsersLoading(true);
      setUsersFailure("");
      try {
        const page = await api.listUsers({
          q: options.query ?? "",
          ...(options.cursor ? { cursor: options.cursor } : {}),
          limit: 20,
        });
        setUsers((current) =>
          options.append ? [...current, ...page.items] : page.items,
        );
        setUserCursor(page.nextCursor);
      } catch (cause) {
        setUsersFailure(accessFailureMessage(cause, "تعذّر تحميل المستخدمين."));
      } finally {
        setUsersLoading(false);
      }
    },
    [api],
  );

  const loadAudit = useCallback(
    async (
      options: {
        append?: boolean;
        cursor?: string;
        action?: string;
        actorId?: string;
      } = {},
    ) => {
      setAuditLoading(true);
      setAuditFailure("");
      try {
        const page = await api.listAudit({
          action: options.action ?? "",
          actorId: options.actorId ?? "",
          ...(options.cursor ? { cursor: options.cursor } : {}),
          limit: 20,
        });
        setAudit((current) =>
          options.append ? [...current, ...page.items] : page.items,
        );
        setAuditCursor(page.nextCursor);
      } catch (cause) {
        setAuditFailure(accessFailureMessage(cause, "تعذّر تحميل سجل التدقيق."));
      } finally {
        setAuditLoading(false);
      }
    },
    [api],
  );

  useEffect(() => {
    if (canManageRoles) {
      const handle = window.setTimeout(() => void loadUsers({ query: "" }), 0);
      return () => window.clearTimeout(handle);
    }
    return undefined;
  }, [canManageRoles, loadUsers]);

  useEffect(() => {
    if (canReadAudit) {
      const handle = window.setTimeout(
        () => void loadAudit({ action: "", actorId: "" }),
        0,
      );
      return () => window.clearTimeout(handle);
    }
    return undefined;
  }, [canReadAudit, loadAudit]);

  function replaceUser(updated: AdminUser) {
    setUsers((current) =>
      current.map((user) => (user.id === updated.id ? updated : user)),
    );
  }

  async function changeRole(user: AdminUser, role: ApplicationRole) {
    setBusyUserId(user.id);
    setFailure("");
    setMessage("");
    try {
      replaceUser(await api.setUserRole(user.id, role));
      setMessage(`تم تعيين الدور ${role} للمستخدم ${user.email}.`);
      if (canReadAudit)
        await loadAudit({ action: auditAction, actorId: auditActorId });
    } catch (cause) {
      setFailure(accessFailureMessage(cause, "تعذّر تحديث الدور."));
    } finally {
      setBusyUserId("");
    }
  }

  async function revokeRole(user: AdminUser) {
    if (!user.role) return;
    setBusyUserId(user.id);
    setFailure("");
    setMessage("");
    try {
      await api.removeUserRole(user.id, user.role);
      setUsers((current) =>
        current.map((entry) =>
          entry.id === user.id
            ? { ...entry, role: null, grantedAt: null, grantedById: null }
            : entry,
        ),
      );
      setMessage(`تم إلغاء دور ${user.role} من المستخدم ${user.email}.`);
      if (canReadAudit)
        await loadAudit({ action: auditAction, actorId: auditActorId });
    } catch (cause) {
      setFailure(accessFailureMessage(cause, "تعذّر إلغاء الدور."));
    } finally {
      setBusyUserId("");
    }
  }

  async function toggleStatus(user: AdminUser) {
    const nextStatus = user.status === "ACTIVE" ? "DISABLED" : "ACTIVE";
    setBusyUserId(user.id);
    setFailure("");
    setMessage("");
    try {
      replaceUser(await api.setUserStatus(user.id, nextStatus));
      setMessage(
        nextStatus === "ACTIVE"
          ? `تم تفعيل حساب ${user.email}.`
          : `تم تعطيل حساب ${user.email}.`,
      );
      if (canReadAudit)
        await loadAudit({ action: auditAction, actorId: auditActorId });
    } catch (cause) {
      setFailure(accessFailureMessage(cause, "تعذّر تحديث حالة الحساب."));
    } finally {
      setBusyUserId("");
    }
  }

  return (
    <section className="content-workspace" aria-label="المستخدمون والأدوار">
      <header className="content-heading">
        <div>
          <p className="eyebrow">التحكم في الوصول</p>
          <h3>المستخدمون والأدوار</h3>
        </div>
        {canManageRoles && (
          <button
            className="quiet-button"
            disabled={usersLoading}
            type="button"
            onClick={() => void loadUsers({ query: search })}
          >
            بحث
          </button>
        )}
      </header>

      {!canManageRoles ? (
        <p className="error-message" role="alert">
          غير مصرح.
        </p>
      ) : (
        <>
          <div className="filter-row">
            <label>
              بحث بالبريد أو الاسم
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
            <button
              className="quiet-button"
              disabled={usersLoading}
              type="button"
              onClick={() => void loadUsers({ query: search })}
            >
              تطبيق البحث
            </button>
          </div>
          {usersFailure && (
            <p className="error-message" role="alert">
              {usersFailure}
            </p>
          )}
          {message && (
            <p className="success-message" role="status">
              {message}
            </p>
          )}
          {failure && (
            <p className="error-message" role="alert">
              {failure}
            </p>
          )}
          {users.length === 0 && !usersLoading ? (
            <p>لا يوجد مستخدمون مطابقون.</p>
          ) : (
            <table className="access-table">
              <thead>
                <tr>
                  <th>البريد الإلكتروني</th>
                  <th>الاسم</th>
                  <th>الدور</th>
                  <th>الحالة</th>
                  <th>الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td dir="ltr">{user.email}</td>
                    <td>{user.displayName ?? "—"}</td>
                    <td>
                      <span className="status-badge">
                        {user.role ?? "بلا دور"}
                      </span>
                    </td>
                    <td>{user.status === "ACTIVE" ? "نشط" : "معطّل"}</td>
                    <td>
                      <div className="user-actions">
                        {user.role !== "ADMIN" && (
                          <button
                            className="quiet-button"
                            disabled={busyUserId === user.id}
                            type="button"
                            onClick={() => void changeRole(user, "ADMIN")}
                          >
                            تعيين ADMIN
                          </button>
                        )}
                        {user.role !== "LEARNER" && (
                          <button
                            className="quiet-button"
                            disabled={busyUserId === user.id}
                            type="button"
                            onClick={() => void changeRole(user, "LEARNER")}
                          >
                            تعيين LEARNER
                          </button>
                        )}
                        {user.role && (
                          <button
                            className="quiet-button"
                            disabled={busyUserId === user.id}
                            type="button"
                            onClick={() => void revokeRole(user)}
                          >
                            إلغاء الدور
                          </button>
                        )}
                        <button
                          className="quiet-button"
                          disabled={busyUserId === user.id}
                          type="button"
                          onClick={() => void toggleStatus(user)}
                        >
                          {user.status === "ACTIVE"
                            ? "تعطيل الحساب"
                            : "تفعيل الحساب"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {userCursor && (
            <button
              className="quiet-button"
              disabled={usersLoading}
              type="button"
              onClick={() =>
                void loadUsers({
                  append: true,
                  cursor: userCursor,
                  query: search,
                })
              }
            >
              تحميل المزيد من المستخدمين
            </button>
          )}
        </>
      )}

      <header className="content-heading" id="audit">
        <div>
          <p className="eyebrow">تتبع العمليات</p>
          <h3>سجل التدقيق</h3>
        </div>
        {canReadAudit && (
          <button
            className="quiet-button"
            disabled={auditLoading}
            type="button"
            onClick={() =>
              void loadAudit({ action: auditAction, actorId: auditActorId })
            }
          >
            تحديث السجل
          </button>
        )}
      </header>
      {!canReadAudit ? (
        <p className="error-message" role="alert">
          غير مصرح.
        </p>
      ) : (
        <>
          <div className="filter-row">
            <label>
              الإجراء
              <input
                type="search"
                value={auditAction}
                onChange={(event) => setAuditAction(event.target.value)}
              />
            </label>
            <label>
              معرّف الفاعل
              <input
                dir="ltr"
                type="search"
                value={auditActorId}
                onChange={(event) => setAuditActorId(event.target.value)}
              />
            </label>
            <button
              className="quiet-button"
              disabled={auditLoading}
              type="button"
              onClick={() =>
                void loadAudit({ action: auditAction, actorId: auditActorId })
              }
            >
              تطبيق التصفية
            </button>
          </div>
          {auditFailure && (
            <p className="error-message" role="alert">
              {auditFailure}
            </p>
          )}
          {audit.length === 0 && !auditLoading ? (
            <p>لا توجد سجلات تدقيق مطابقة.</p>
          ) : (
            <table className="access-table">
              <thead>
                <tr>
                  <th>الوقت</th>
                  <th>الفاعل</th>
                  <th>الإجراء</th>
                  <th>الكيان</th>
                  <th>التفاصيل</th>
                </tr>
              </thead>
              <tbody>
                {audit.map((entry) => (
                  <tr key={entry.id}>
                    <td dir="ltr">{entry.at}</td>
                    <td dir="ltr">{entry.actorId ?? "—"}</td>
                    <td dir="ltr">{entry.action}</td>
                    <td dir="ltr">
                      {entry.entityType}
                      {entry.entityId ? `: ${entry.entityId}` : ""}
                    </td>
                    <td dir="ltr">
                      <code>{JSON.stringify(entry.data)}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {auditCursor && (
            <button
              className="quiet-button"
              disabled={auditLoading}
              type="button"
              onClick={() =>
                void loadAudit({
                  append: true,
                  cursor: auditCursor,
                  action: auditAction,
                  actorId: auditActorId,
                })
              }
            >
              تحميل المزيد من السجلات
            </button>
          )}
        </>
      )}
    </section>
  );
}

function accessFailureMessage(cause: unknown, fallback: string): string {
  if (cause instanceof AdminApiError && cause.status === 409) {
    return "تعذّر تنفيذ العملية. لا يمكن تعديل آخر مسؤول نشط.";
  }
  if (cause instanceof AdminApiError && cause.status === 403) {
    return "لم تعد هذه الجلسة مخولة لهذا الإجراء.";
  }
  return `${fallback} أعد المحاولة.`;
}
