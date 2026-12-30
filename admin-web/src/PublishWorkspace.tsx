import { useCallback, useEffect, useState } from "react";
import { AdminApiError } from "./admin-api";
import type {
  ContentAdminApi,
  PublishQueueEntry,
  VersionDetail,
} from "./admin-api";
import { stateLabel } from "./content-states";

type Props = { api: ContentAdminApi };

export function PublishWorkspace({ api }: Props) {
  const [queue, setQueue] = useState<PublishQueueEntry[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [detail, setDetail] = useState<VersionDetail | null>(null);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState("");
  const [message, setMessage] = useState("");

  const refreshQueue = useCallback(async () => {
    setBusy(true);
    setFailure("");
    try {
      const next = await api.listPublishQueue();
      setQueue(next);
      setSelectedId((current) => {
        if (current && !next.some((entry) => entry.id === current)) {
          setDetail(null);
          return "";
        }
        return current;
      });
    } catch {
      setFailure("تعذّر تحميل قائمة النشر. أعد المحاولة.");
    } finally {
      setBusy(false);
    }
  }, [api]);

  useEffect(() => {
    const handle = window.setTimeout(() => void refreshQueue(), 0);
    return () => window.clearTimeout(handle);
  }, [refreshQueue]);

  async function openVersion(versionId: string) {
    setBusy(true);
    setFailure("");
    setMessage("");
    try {
      setSelectedId(versionId);
      setDetail(await api.getVersionDetail(versionId));
    } catch {
      setFailure("تعذّر تحميل تفاصيل النسخة. أعد المحاولة.");
    } finally {
      setBusy(false);
    }
  }

  async function publish() {
    if (!detail || pending) return;
    setBusy(true);
    setPending(true);
    setFailure("");
    setMessage("");
    try {
      // The published state is shown only after the server confirms it.
      const result = await api.publishVersion(detail.version.id);
      setMessage(
        result.reactivated
          ? `أُعيد إظهار المحتوى بعد المراجعة والاعتماد، ونُشرت النسخة ${result.version.number}.`
          : `نُشرت النسخة ${result.version.number} وأصبحت متاحة للمتعلمين.`,
      );
      setSelectedId("");
      setDetail(null);
      const next = await api.listPublishQueue();
      setQueue(next);
    } catch (cause) {
      setFailure(describePublishFailure(cause));
    } finally {
      setPending(false);
      setBusy(false);
    }
  }

  return (
    <section
      className="content-workspace"
      id="publication"
      aria-label="نشر المحتوى المعتمد"
    >
      <header className="content-heading">
        <div>
          <p className="eyebrow">نشر المحتوى للمتعلمين</p>
          <h3>النشر</h3>
        </div>
        <button
          className="quiet-button"
          type="button"
          disabled={busy}
          onClick={() => void refreshQueue()}
        >
          تحديث القائمة
        </button>
      </header>
      <p className="content-notice">
        تُنشر النسخ المعتمدة فقط. لا تظهر حالة النشر إلا بعد تأكيد الخادم، وتبقى
        النسخة المنشورة السابقة متاحة إذا فشل النشر.
      </p>
      {failure && (
        <p className="error-message" role="alert">
          {failure}
        </p>
      )}
      {message && (
        <p className="success-message" role="status">
          {message}
        </p>
      )}
      <div className="content-columns">
        <section
          className="content-panel"
          aria-labelledby="publish-queue-heading"
        >
          <h4 id="publish-queue-heading">النسخ المعتمدة الجاهزة للنشر</h4>
          {queue.map((entry) => (
            <button
              key={entry.id}
              className="item-select review-queue-item"
              type="button"
              aria-pressed={selectedId === entry.id}
              onClick={() => void openVersion(entry.id)}
            >
              {String(entry.author?.email ?? entry.item.type)} · النسخة{" "}
              {entry.number}
              <small>
                <span
                  className={`status-badge status-${entry.state.toLowerCase()}`}
                >
                  {stateLabel(entry.state)}
                </span>{" "}
                {new Date(entry.updatedAt).toLocaleString("ar")}
                {entry.item.hiddenAt ? " · محتوى مخفي" : ""}
              </small>
            </button>
          ))}
          {!queue.length && (
            <p>{busy ? "جارٍ التحميل…" : "لا توجد نسخ معتمدة بانتظار النشر."}</p>
          )}
        </section>
        <section
          className="content-panel"
          aria-labelledby="publish-detail-heading"
        >
          <h4 id="publish-detail-heading">تفاصيل النسخة</h4>
          {detail ? (
            <div className="review-detail">
              <p>
                النسخة {detail.version.number} ·{" "}
                <span
                  className={`status-badge status-${detail.version.state.toLowerCase()}`}
                >
                  {stateLabel(detail.version.state)}
                </span>{" "}
                · {detail.author.email}
              </p>
              {detail.item.hiddenAt && (
                <p className="field-note">
                  هذا العنصر مخفي حاليًا. إعادة إظهاره تتطلب مراجعة واعتمادًا
                  جديدين قبل النشر.
                </p>
              )}
              {typeof detail.version.payload.titleAr === "string" && (
                <p>
                  <strong>{detail.version.payload.titleAr}</strong>
                </p>
              )}
              {!detail.completeness.complete && (
                <p className="error-message" role="alert">
                  بيانات ناقصة: {detail.completeness.missingFields.join(", ")}
                </p>
              )}
              <div className="workflow-actions">
                <button
                  className="primary-button"
                  type="button"
                  disabled={busy || pending}
                  onClick={() => void publish()}
                >
                  {pending ? "جارٍ النشر…" : "نشر النسخة"}
                </button>
              </div>
            </div>
          ) : (
            <p>اختر نسخة معتمدة من القائمة لنشرها.</p>
          )}
        </section>
      </div>
    </section>
  );
}

function describePublishFailure(cause: unknown): string {
  if (cause instanceof AdminApiError) {
    if (cause.code === "PUBLISH_CHECKS_FAILED") {
      const failedChecks = Array.isArray(cause.fields?.failedChecks)
        ? (cause.fields.failedChecks as Array<{ message?: unknown }>)
            .map((entry) =>
              typeof entry.message === "string" ? entry.message : "",
            )
            .filter(Boolean)
        : [];
      return failedChecks.length
        ? `فشل فحص النشر: ${failedChecks.join(" ")}`
        : "فشل فحص النشر. راجع بيانات النسخة قبل إعادة المحاولة.";
    }
    if (cause.code === "CONTENT_HASH_MISMATCH") {
      return "تغيّر محتوى النسخة بعد الاعتماد. يجب مراجعتها واعتمادها من جديد.";
    }
    if (
      cause.code === "CONTENT_NOT_APPROVED" ||
      cause.code === "INVALID_CONTENT_TRANSITION"
    ) {
      return "النسخة ليست معتمدة للنشر.";
    }
    if (cause.code === "REACTIVATION_APPROVAL_REQUIRED") {
      return "إعادة إظهار المحتوى المخفي تتطلب مراجعة واعتمادًا جديدين.";
    }
  }
  return "تعذّر النشر. لم تتغير حالة النشر. أعد المحاولة.";
}
