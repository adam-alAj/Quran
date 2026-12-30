import { useEffect, useState, type FormEvent } from "react";
import {
  AdminApiError,
  AdminSessionExpiredError,
  AdminApiClient,
  adminApi,
  type AdminApi,
  type AccessAdminApi,
  type ContentAdminApi,
  type AdminSession,
} from "./admin-api";
import { AccessWorkspace } from "./AccessWorkspace";
import { AdminSessionContext, useCan } from "./admin-session";
import { ContentWorkspace } from "./ContentWorkspace";
import { PublishWorkspace } from "./PublishWorkspace";
import { ReviewWorkspace } from "./ReviewWorkspace";

type AppProps = {
  api?: AdminApi;
  contentApi?: ContentAdminApi;
  accessApi?: AccessAdminApi;
};

export function App({ api = adminApi, contentApi, accessApi }: AppProps) {
  const [session, setSession] = useState<AdminSession | null>(null);
  const [booting, setBooting] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [reauthPassword, setReauthPassword] = useState("");
  const [reauthOpen, setReauthOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void api
      .restore()
      .then((restored) => {
        if (active) setSession(restored);
      })
      .catch(() => {
        if (active)
          setError("تعذر الاتصال بالخدمة. تحقق من الاتصال وحاول مرة أخرى.");
      })
      .finally(() => {
        if (active) setBooting(false);
      });
    return () => {
      active = false;
    };
  }, [api]);

  async function submitLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await signIn(email, password);
  }

  async function submitReauth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await signIn(email, reauthPassword);
  }

  async function signIn(loginEmail: string, loginPassword: string) {
    setBusy(true);
    setError(null);
    try {
      const nextSession = await api.login(loginEmail, loginPassword);
      setSession(nextSession);
      setEmail(loginEmail);
      setPassword("");
      setReauthPassword("");
      setReauthOpen(false);
    } catch (cause) {
      setError(
        cause instanceof AdminApiError && cause.status === 403
          ? "هذا الحساب لا يملك صلاحية دخول الإدارة."
          : cause instanceof AdminApiError && cause.status === 401
            ? "البريد الإلكتروني أو كلمة المرور غير صحيحة."
            : "تعذر تسجيل الدخول. حاول مرة أخرى.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function checkSession() {
    setBusy(true);
    setError(null);
    try {
      setSession(await api.currentSession());
    } catch (cause) {
      if (cause instanceof AdminSessionExpiredError) {
        setReauthOpen(true);
        setError("انتهت الجلسة. أعد تسجيل الدخول للمتابعة.");
      } else if (cause instanceof AdminApiError && cause.status === 403) {
        setSession(null);
        setError("لم تعد هذه الجلسة مخولة لدخول الإدارة.");
      } else {
        setError("تعذر التحقق من الجلسة. حاول مرة أخرى.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    setBusy(true);
    try {
      await api.logout();
    } finally {
      setSession(null);
      setReauthOpen(false);
      setPassword("");
      setReauthPassword("");
      setBusy(false);
    }
  }

  if (booting) {
    return (
      <main className="shell" lang="ar" dir="rtl" aria-busy="true">
        <p role="status">جارٍ التحقق من الجلسة الإدارية…</p>
      </main>
    );
  }

  return (
    <main className="shell" lang="ar" dir="rtl">
      <header className="topbar">
        <span className="brand-mark" aria-hidden="true">
          ق
        </span>
        <div>
          <p className="eyebrow">منصة التعلم</p>
          <h1>مساحة الإدارة</h1>
        </div>
      </header>

      {session ? (
        <AdminWorkspace
          session={session}
          busy={busy}
          onCheckSession={() => void checkSession()}
          onLogout={() => void logout()}
          contentApi={
            contentApi ?? (api instanceof AdminApiClient ? api : undefined)
          }
          accessApi={
            accessApi ?? (api instanceof AdminApiClient ? api : undefined)
          }
        />
      ) : (
        <section
          className="welcome-card auth-card"
          aria-labelledby="login-title"
        >
          <p className="eyebrow">دخول آمن</p>
          <h2 id="login-title">تسجيل دخول الإدارة</h2>
          <p>هذه الواجهة مخصصة لحسابات الإدارة المعتمدة.</p>
          <form
            className="auth-form"
            onSubmit={(event) => void submitLogin(event)}
          >
            <label>
              البريد الإلكتروني
              <input
                autoComplete="username"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </label>
            <label>
              كلمة المرور
              <input
                autoComplete="current-password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </label>
            <button className="primary-button" disabled={busy} type="submit">
              {busy ? "جارٍ التحقق…" : "تسجيل الدخول"}
            </button>
          </form>
          {error && (
            <p className="error-message" role="alert">
              {error}
            </p>
          )}
        </section>
      )}

      {reauthOpen && session && (
        <div className="dialog-backdrop">
          <section
            aria-labelledby="reauth-title"
            aria-modal="true"
            className="reauth-dialog"
            role="dialog"
          >
            <p className="eyebrow">انتهت الجلسة</p>
            <h2 id="reauth-title">أعد التحقق من هويتك</h2>
            <p>تظل مساحة العمل مفتوحة حتى تعيد تسجيل الدخول أو تنهي الجلسة.</p>
            <form
              className="auth-form"
              onSubmit={(event) => void submitReauth(event)}
            >
              <label>
                كلمة المرور لحساب {email}
                <input
                  autoComplete="current-password"
                  type="password"
                  value={reauthPassword}
                  onChange={(event) => setReauthPassword(event.target.value)}
                  required
                />
              </label>
              <button className="primary-button" disabled={busy} type="submit">
                متابعة
              </button>
            </form>
            {error && (
              <p className="error-message" role="alert">
                {error}
              </p>
            )}
          </section>
        </div>
      )}
    </main>
  );
}

type AdminWorkspaceProps = {
  session: AdminSession;
  busy: boolean;
  onCheckSession: () => void;
  onLogout: () => void;
  contentApi?: ContentAdminApi;
  accessApi?: AccessAdminApi;
};

function AdminWorkspace({
  session,
  busy,
  onCheckSession,
  onLogout,
  contentApi,
  accessApi,
}: AdminWorkspaceProps) {
  return (
    <AdminSessionContext.Provider value={session}>
      <section
        className="welcome-card admin-card"
        aria-labelledby="workspace-title"
      >
        <header className="workspace-heading">
          <div>
            <p className="eyebrow">جلسة موثقة بدور ADMIN</p>
            <h2 id="workspace-title">لوحة الإدارة</h2>
          </div>
          <button
            className="quiet-button"
            disabled={busy}
            onClick={onLogout}
            type="button"
          >
            تسجيل الخروج
          </button>
        </header>
        <AdminNavigation />
        {contentApi && <ContentWorkspace api={contentApi} />}
        {contentApi && <ReviewWorkspace api={contentApi} />}
        {contentApi && <PublishWorkspace api={contentApi} />}
        {accessApi && <AccessWorkspace api={accessApi} />}
        <div className="workspace-panel">
          <h3>إدارة المحتوى</h3>
          <p>
            تم التحقق من صلاحيات الإدارة. يمكن متابعة العمل ضمن مساحة الإدارة.
          </p>
        </div>
        <button
          className="quiet-button"
          disabled={busy}
          onClick={onCheckSession}
          type="button"
        >
          التحقق من الجلسة
        </button>
      </section>
    </AdminSessionContext.Provider>
  );
}

function AdminNavigation() {
  const canManageContent = useCan("admin.content-access");
  if (!canManageContent)
    return (
      <p className="error-message" role="alert">
        غير مصرح.
      </p>
    );
  return (
    <nav aria-label="أقسام الإدارة" className="admin-navigation">
      <a href="#overview">نظرة عامة</a>
      <a href="#content">إدارة المحتوى</a>
      <a href="#reviews">المراجعة</a>
      <a href="#publication">النشر</a>
      <a href="#users">المستخدمون والأدوار</a>
      <a href="#audit">سجل التدقيق</a>
    </nav>
  );
}
