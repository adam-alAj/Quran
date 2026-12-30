import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { AdminApiError } from "./admin-api";
import type {
  ContentAdminApi,
  ReviewAnnotation,
  ReviewQueueEntry,
  VersionDetail,
} from "./admin-api";
import { stateLabel } from "./content-states";

type Props = { api: ContentAdminApi };

export function ReviewWorkspace({ api }: Props) {
  const [queue, setQueue] = useState<ReviewQueueEntry[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [detail, setDetail] = useState<VersionDetail | null>(null);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const [message, setMessage] = useState("");

  const refreshQueue = useCallback(async () => {
    setBusy(true);
    setFailure("");
    try {
      const next = await api.listReviewQueue();
      setQueue(next);
      if (selectedId && !next.some((entry) => entry.id === selectedId)) {
        setSelectedId("");
        setDetail(null);
      }
    } catch {
      setFailure("تعذّر تحميل قائمة المراجعة. أعد المحاولة.");
    } finally {
      setBusy(false);
    }
  }, [api, selectedId]);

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
      setComment("");
    } catch {
      setFailure("تعذّر تحميل تفاصيل النسخة. أعد المحاولة.");
    } finally {
      setBusy(false);
    }
  }

  async function decide(decision: "approve" | "reject") {
    if (!detail) return;
    setBusy(true);
    setFailure("");
    setMessage("");
    try {
      if (decision === "approve") {
        await api.approveVersion(
          detail.version.id,
          comment.trim() ? comment.trim() : undefined,
        );
        setMessage("اعتُمدت النسخة وسُجّل القرار وهويته ووقته.");
      } else {
        if (!comment.trim()) {
          setFailure("أدخل سبب الرفض قبل إرسال القرار.");
          setBusy(false);
          return;
        }
        await api.rejectVersion(detail.version.id, comment.trim());
        setMessage("رُفضت النسخة وأُعيدت إلى المسودة مع سبب الرفض.");
      }
      setComment("");
      setSelectedId("");
      setDetail(null);
      const next = await api.listReviewQueue();
      setQueue(next);
    } catch (cause) {
      if (
        cause instanceof AdminApiError &&
        cause.code === "INVALID_CONTENT_TRANSITION"
      ) {
        setFailure("تغيّرت حالة النسخة. أعد تحميل قائمة المراجعة.");
      } else {
        setFailure("تعذّر تسجيل القرار. أعد المحاولة.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="content-workspace" aria-label="المراجعة والاعتماد">
      <header className="content-heading">
        <div>
          <p className="eyebrow">مراجعة المحتوى التعليمي</p>
          <h3>قائمة المراجعة</h3>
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
        اعتماد المحتوى يتطلب تحققًا مؤهلًا من صحة المادة قبل النشر. دور ADMIN يسمح
        بالإجراء ولا يُعد شهادة تأهيل ديني أو تربوي.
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
          aria-labelledby="review-queue-heading"
        >
          <h4 id="review-queue-heading">النسخ قيد المراجعة</h4>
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
              </small>
            </button>
          ))}
          {!queue.length && (
            <p>{busy ? "جارٍ التحميل…" : "لا توجد نسخ قيد المراجعة."}</p>
          )}
        </section>
        <section
          className="content-panel"
          aria-labelledby="review-detail-heading"
        >
          <h4 id="review-detail-heading">تفاصيل النسخة</h4>
          {detail ? (
            <ReviewDetail
              detail={detail}
              comment={comment}
              busy={busy}
              onComment={setComment}
              onDecide={(decision) => void decide(decision)}
            />
          ) : (
            <p>اختر نسخة من قائمة المراجعة لعرضها.</p>
          )}
        </section>
      </div>
    </section>
  );
}

function ReviewDetail({
  detail,
  comment,
  busy,
  onComment,
  onDecide,
}: {
  detail: VersionDetail;
  comment: string;
  busy: boolean;
  onComment: (value: string) => void;
  onDecide: (decision: "approve" | "reject") => void;
}) {
  const payload = detail.version.payload;
  const blocks = arrayOfObjects(payload.blocks);
  const objectives = Array.isArray(payload.objectives)
    ? payload.objectives.filter(
        (item): item is string => typeof item === "string",
      )
    : [];
  const resources = arrayOfObjects(payload.resources);
  const annotations = useMemo(() => collectAnnotations(payload), [payload]);
  const ruleNames = useMemo(
    () =>
      new Map(
        detail.references.rules.map((rule) => [
          rule.id,
          rule.nameAr ?? rule.id,
        ]),
      ),
    [detail.references.rules],
  );
  const canDecide = detail.version.state === "UNDER_REVIEW";

  return (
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
      {!detail.completeness.complete && (
        <p className="error-message" role="alert">
          بيانات ناقصة: {detail.completeness.missingFields.join(", ")}
        </p>
      )}
      <section aria-label="الشرح والنصوص">
        <h5>الشرح والأهداف والأنواع</h5>
        {objectives.length > 0 && (
          <ul>
            {objectives.map((objective, index) => (
              <li key={index}>{objective}</li>
            ))}
          </ul>
        )}
        {blocks.map((block, index) => (
          <article key={String(block.id ?? index)} className="review-block">
            <strong>{String(block.type ?? "BLOCK")}</strong>
            {typeof block.textAr === "string" && <p>{block.textAr}</p>}
          </article>
        ))}
        {!blocks.length && objectives.length === 0 && (
          <p>لا توجد كتل شرح مسجلة في هذه النسخة.</p>
        )}
      </section>
      <section aria-label="الآيات والتجويد">
        <h5>الآيات المرجعية والتجويد</h5>
        {detail.references.verses.length ? (
          detail.references.verses.map((verse) => (
            <div key={verse.id} className="verse-review">
              <p>
                {verse.surahNameAr} · الآية {verse.ayahNo}
              </p>
              <HighlightedVerse
                verse={verse}
                annotations={annotations}
                ruleNames={ruleNames}
              />
            </div>
          ))
        ) : (
          <p>لا توجد آيات مستوردة مرتبطة بهذه النسخة.</p>
        )}
        <ul>
          {detail.references.rules.map((rule) => (
            <li key={rule.id}>الحكم: {rule.nameAr ?? rule.id}</li>
          ))}
        </ul>
        {annotations.map((annotation, index) => (
          <p key={annotation.id ?? index} className="field-note">
            نطاق ({annotation.startCp}–{annotation.endCp}) ·{" "}
            {ruleNames.get(annotation.ruleId) ?? annotation.ruleId}:{" "}
            {annotation.explanationAr}
          </p>
        ))}
      </section>
      <section aria-label="الوسائط والمصادر">
        <h5>التسجيلات والمصادر</h5>
        {detail.references.audio.length ? (
          detail.references.audio.map((asset) => (
            <article key={asset.id} className="review-block">
              <p>
                {asset.mime} · {Math.round(asset.durationMs / 1000)} ثانية ·{" "}
                {asset.bytes} بايت
              </p>
              <p className="field-note">
                المصدر: {asset.source} · الحقوق: {asset.rightsRef}
              </p>
              {asset.signedUrl ? (
                <audio controls preload="none" src={asset.signedUrl} />
              ) : (
                <p className="field-note">رابط الصوت غير متاح مؤقتًا.</p>
              )}
            </article>
          ))
        ) : (
          <p>لا توجد تسجيلات صوتية مرتبطة.</p>
        )}
        {resources.length ? (
          <ul>
            {resources.map((resource, index) => (
              <li key={String(resource.id ?? index)}>
                {String(resource.labelAr ?? "مصدر")} ·{" "}
                {typeof resource.url === "string" ? resource.url : ""} ·{" "}
                {String(resource.rightsStatus ?? "")}
              </li>
            ))}
          </ul>
        ) : (
          <p>لا توجد مصادر خارجية مرتبطة.</p>
        )}
      </section>
      <section aria-label="الفرق عن النسخة المنشورة">
        <h5>الفرق عن النسخة المنشورة</h5>
        {detail.publishedVersion ? (
          detail.changes.length ? (
            <table className="diff-table">
              <thead>
                <tr>
                  <th>الحقل</th>
                  <th>النوع</th>
                  <th>المنشور</th>
                  <th>المسودة</th>
                </tr>
              </thead>
              <tbody>
                {detail.changes.map((change) => (
                  <tr key={change.path}>
                    <td>{change.path}</td>
                    <td>{change.kind}</td>
                    <td>{formatValue(change.before)}</td>
                    <td>{formatValue(change.after)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>لا توجد فروق عن النسخة المنشورة.</p>
          )
        ) : (
          <p>لا توجد نسخة منشورة لهذا العنصر بعد.</p>
        )}
      </section>
      <section aria-label="سجل المراجعة">
        <h5>سجل القرارات</h5>
        <ul>
          {detail.reviewRecords.map((record) => (
            <li key={record.id}>
              {record.decision} · {record.actor?.email ?? "مستخدم غير معروف"} ·{" "}
              {new Date(record.at).toLocaleString("ar")}
              {record.comment ? ` · ${record.comment}` : ""}
            </li>
          ))}
        </ul>
      </section>
      {canDecide ? (
        <div className="content-form">
          <label>
            ملاحظات القرار
            <textarea
              aria-label="ملاحظات القرار"
              rows={3}
              value={comment}
              onChange={(event) => onComment(event.target.value)}
            />
          </label>
          <div className="workflow-actions">
            <button
              className="primary-button"
              type="button"
              disabled={busy}
              onClick={() => onDecide("approve")}
            >
              اعتماد
            </button>
            <button
              className="quiet-button"
              type="button"
              disabled={busy}
              onClick={() => onDecide("reject")}
            >
              رفض
            </button>
          </div>
        </div>
      ) : (
        <p className="field-note">
          القرار متاح فقط للنسخ التي حالتها قيد المراجعة.
        </p>
      )}
    </div>
  );
}

function HighlightedVerse({
  verse,
  annotations,
  ruleNames,
}: {
  verse: VersionDetail["references"]["verses"][number];
  annotations: ReviewAnnotation[];
  ruleNames: Map<string, string>;
}) {
  const codePoints = useMemo(() => [...verse.text], [verse.text]);
  const relevant = annotations.filter(
    (annotation) =>
      annotation.verseId === verse.id &&
      Number.isInteger(annotation.startCp) &&
      Number.isInteger(annotation.endCp) &&
      annotation.startCp >= 0 &&
      annotation.endCp > annotation.startCp &&
      annotation.endCp <= codePoints.length,
  );
  const boundaries = new Set<number>([0, codePoints.length]);
  for (const annotation of relevant) {
    boundaries.add(annotation.startCp);
    boundaries.add(annotation.endCp);
  }
  const sorted = [...boundaries].sort((left, right) => left - right);
  const segments: ReactNode[] = [];
  for (let index = 0; index < sorted.length - 1; index += 1) {
    const start = sorted[index] ?? 0;
    const end = sorted[index + 1] ?? 0;
    if (end <= start) continue;
    const text = codePoints.slice(start, end).join("");
    const covering = relevant.find(
      (annotation) => annotation.startCp <= start && annotation.endCp >= end,
    );
    if (covering) {
      segments.push(
        <mark
          key={`${start}-${end}`}
          title={`${ruleNames.get(covering.ruleId) ?? covering.ruleId}: ${covering.explanationAr}`}
        >
          {text}
        </mark>,
      );
    } else {
      segments.push(<span key={`${start}-${end}`}>{text}</span>);
    }
  }
  return (
    <q className="verse-text" lang="ar" dir="rtl">
      {segments}
    </q>
  );
}

function arrayOfObjects(value: unknown): Array<Record<string, unknown>> {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item): item is Record<string, unknown> =>
      Boolean(item) && typeof item === "object" && !Array.isArray(item),
  );
}

function collectAnnotations(
  payload: Record<string, unknown>,
): ReviewAnnotation[] {
  const result: ReviewAnnotation[] = [];
  for (const example of arrayOfObjects(payload.examples)) {
    for (const annotation of arrayOfObjects(example.annotations)) {
      if (
        typeof annotation.verseId === "string" &&
        typeof annotation.ruleId === "string" &&
        typeof annotation.explanationAr === "string" &&
        typeof annotation.startCp === "number" &&
        typeof annotation.endCp === "number"
      ) {
        result.push({
          id: typeof annotation.id === "string" ? annotation.id : undefined,
          verseId: annotation.verseId,
          ruleId: annotation.ruleId,
          explanationAr: annotation.explanationAr,
          startCp: annotation.startCp,
          endCp: annotation.endCp,
        });
      }
    }
  }
  return result;
}

function formatValue(value: unknown): string {
  if (typeof value === "string") return value;
  return JSON.stringify(value);
}
