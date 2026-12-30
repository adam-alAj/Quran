import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { AdminApiError } from "./admin-api";
import type {
  AudioAsset,
  ContentAdminApi,
  ContentItem,
  ContentType,
  ImportedVerse,
} from "./admin-api";
import { stateLabel } from "./content-states";

const sections: Array<{ type: ContentType; label: string }> = [
  { type: "STAGE", label: "المراحل" },
  { type: "TOPIC", label: "الموضوعات" },
  { type: "LESSON", label: "الدروس" },
  { type: "TAJWEED_RULE", label: "أحكام التجويد" },
  { type: "DICTIONARY_ENTRY", label: "المعجم" },
  { type: "RECITER", label: "القُرّاء" },
  { type: "DISCLAIMER", label: "التنويه" },
];

type Props = { api: ContentAdminApi };

export function ContentWorkspace({ api }: Props) {
  const [type, setType] = useState<ContentType>("STAGE");
  const [items, setItems] = useState<ContentItem[]>([]);
  const [parentItems, setParentItems] = useState<ContentItem[]>([]);
  const [verses, setVerses] = useState<ImportedVerse[]>([]);
  const [audioAssets, setAudioAssets] = useState<AudioAsset[]>([]);
  const [parentId, setParentId] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [title, setTitle] = useState("");
  const [payloadText, setPayloadText] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [failure, setFailure] = useState("");
  const [rules, setRules] = useState<ContentItem[]>([]);
  const [verseId, setVerseId] = useState("");
  const [ruleId, setRuleId] = useState("");
  const [spanStart, setSpanStart] = useState("0");
  const [spanEnd, setSpanEnd] = useState("1");
  const [explanation, setExplanation] = useState("");
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioSource, setAudioSource] = useState("");
  const [rightsRef, setRightsRef] = useState("");

  const selected = useMemo(
    () => items.find((item) => item.id === selectedId),
    [items, selectedId],
  );
  const parentChoices =
    type === "TOPIC"
      ? parentItems.filter((item) => item.type === "STAGE")
      : type === "LESSON"
        ? parentItems.filter((item) => item.type === "TOPIC")
        : [];

  const refresh = useCallback(
    async (
      nextType = type,
      preserveSelection = selectedId,
      filterParentId = parentId,
    ) => {
      setBusy(true);
      setFailure("");
      try {
        const [nextItems, nextVerses, stages, topics, nextRules, nextAudio] =
          await Promise.all([
            api.listItems(
              nextType,
              (nextType === "TOPIC" || nextType === "LESSON") && filterParentId
                ? filterParentId
                : undefined,
            ),
            api.listVerses(),
            api.listItems("STAGE"),
            api.listItems("TOPIC"),
            api.listItems("TAJWEED_RULE"),
            api.listAudio(),
          ]);
        setItems(nextItems);
        setParentItems([...stages, ...topics]);
        setRules(nextRules);
        setVerses(nextVerses);
        setAudioAssets(nextAudio);
        if (!nextItems.some((item) => item.id === preserveSelection))
          setSelectedId("");
      } catch {
        setFailure("تعذّر تحميل المحتوى. أعد المحاولة.");
      } finally {
        setBusy(false);
      }
    },
    [api, parentId, selectedId, type],
  );

  useEffect(() => {
    const handle = window.setTimeout(() => void refresh(type), 0);
    return () => window.clearTimeout(handle);
  }, [refresh, type]);

  function itemLabel(item: ContentItem) {
    const payload = item.versions[0]?.payload ?? {};
    return String(
      payload.titleAr ??
        payload.nameAr ??
        payload.termAr ??
        payload.textAr ??
        `${item.type} ${item.position + 1}`,
    );
  }

  function currentPayload(): Record<string, unknown> {
    try {
      const parsed: unknown = JSON.parse(payloadText);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      // Fall back to the last server version while the editor contains invalid JSON.
    }
    return selected?.versions[0]?.payload ?? {};
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setFailure("");
    try {
      const key =
        type === "TAJWEED_RULE" || type === "RECITER"
          ? "nameAr"
          : type === "DICTIONARY_ENTRY"
            ? "termAr"
            : type === "DISCLAIMER"
              ? "textAr"
              : "titleAr";
      const created = await api.createItem({
        type,
        ...(parentId ? { parentId } : {}),
        position: items.length,
        payload: {
          [key]: title,
          ...(type === "LESSON"
            ? { objectives: [], blocks: [], examples: [], resources: [] }
            : {}),
        },
      });
      setSelectedId(created.id);
      setPayloadText(
        JSON.stringify(created.versions[0]?.payload ?? {}, null, 2),
      );
      setTitle("");
      setMessage("حُفظت المسودة مع سجل التدقيق.");
      await refresh(type, created.id, parentId);
    } catch {
      setFailure("تعذّر حفظ المسودة. تحقّق من الحقول ثم أعد المحاولة.");
    } finally {
      setBusy(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const version = selected?.versions[0];
    if (!version) return;
    setBusy(true);
    setFailure("");
    try {
      const payload = JSON.parse(payloadText) as Record<string, unknown>;
      await api.updateVersion(version.id, version.lockVersion, payload);
      setMessage("حُفظت تعديلات المسودة وسُجّل التغيير.");
      await refresh();
    } catch {
      setFailure(
        "تعذّر الحفظ. تحقّق من JSON أو أعد تحميل النسخة إذا عدّلها مستخدم آخر.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function submitForReview(versionId: string) {
    setBusy(true);
    setFailure("");
    try {
      await api.submitVersion(versionId);
      setMessage("أُرسلت النسخة للمراجعة وحُفظ سجل الإرسال.");
      await refresh();
    } catch (cause) {
      if (
        cause instanceof AdminApiError &&
        cause.code === "CONTENT_INCOMPLETE"
      ) {
        const missing = Array.isArray(cause.fields?.missingFields)
          ? (cause.fields.missingFields as unknown[]).join(", ")
          : "";
        setFailure(`لا يمكن الإرسال. الحقول الناقصة: ${missing}`);
      } else {
        setFailure(
          "تعذّر إرسال النسخة للمراجعة. تحقّق من الحالة ثم أعد المحاولة.",
        );
      }
    } finally {
      setBusy(false);
    }
  }

  function move(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const reordered = [...items];
    const moved = reordered[index];
    const displaced = reordered[target];
    if (!moved || !displaced) return;
    reordered[index] = displaced;
    reordered[target] = moved;
    const normalized = reordered.map((item, position) => ({
      id: item.id,
      position,
    }));
    setItems(reordered.map((item, position) => ({ ...item, position })));
    void api
      .reorder(parentId || undefined, normalized)
      .then(() => setMessage("حُفظ ترتيب العناصر."))
      .catch(() => setFailure("تعذّر حفظ الترتيب. أعد تحميل القائمة."));
  }

  async function addVerse(verse: ImportedVerse) {
    const current = currentPayload();
    const examples = Array.isArray(current.examples) ? current.examples : [];
    const example = {
      id: crypto.randomUUID(),
      verseIds: [verse.id],
      verseHashes: [verse.textSha256],
      annotations: [],
    };
    const next = { ...current, examples: [...examples, example] };
    setPayloadText(JSON.stringify(next, null, 2));
    setMessage(
      "أُضيف مرجع الآية المستوردة إلى محرر المسودة. لا يمكن إدخال نص آية يدويًا.",
    );
  }

  function addAnnotation() {
    if (!verseId || !ruleId || !explanation.trim()) {
      setFailure("اختر آية وحكمًا وأدخل شرح التعليق.");
      return;
    }
    try {
      const current = currentPayload();
      const examples = Array.isArray(current.examples)
        ? [...current.examples]
        : [];
      const match = examples.find(
        (example) =>
          example &&
          typeof example === "object" &&
          Array.isArray((example as Record<string, unknown>).verseIds) &&
          ((example as Record<string, unknown>).verseIds as unknown[]).includes(
            verseId,
          ),
      ) as Record<string, unknown> | undefined;
      const verse = verses.find((item) => item.id === verseId);
      if (!verse)
        throw new Error("The selected imported verse is no longer available.");
      const annotation = {
        id: crypto.randomUUID(),
        verseId,
        startCp: Number(spanStart),
        endCp: Number(spanEnd),
        ruleId,
        explanationAr: explanation,
      };
      const nextExamples = match
        ? examples.map((example) =>
            example === match
              ? {
                  ...match,
                  annotations: [
                    ...(Array.isArray(match.annotations)
                      ? match.annotations
                      : []),
                    annotation,
                  ],
                }
              : example,
          )
        : [
            ...examples,
            {
              id: crypto.randomUUID(),
              verseIds: [verseId],
              verseHashes: [verse.textSha256],
              annotations: [annotation],
            },
          ];
      setPayloadText(
        JSON.stringify({ ...current, examples: nextExamples }, null, 2),
      );
      setMessage("أُضيف التعليق إلى المسودة؛ احفظ النسخة لتثبيته.");
    } catch {
      setFailure("تعذّر إعداد التعليق. أعد تحميل النسخة.");
    }
  }

  async function uploadAudio(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected?.reciter?.id || !audioFile) return;
    setBusy(true);
    setFailure("");
    try {
      await api.uploadAudio({
        file: audioFile,
        reciterId: selected.reciter.id,
        source: audioSource,
        rightsRef,
      });
      setAudioFile(null);
      setAudioSource("");
      setRightsRef("");
      setMessage("حُفظ الملف الصوتي الخاص مع بيانات المصدر والحقوق.");
      await refresh();
    } catch {
      setFailure(
        "تعذّر رفع الصوت. يلزم ملف M4A/AAC-LC أحادي القناة ضمن حد 10 MB مع بيانات المصدر والحقوق.",
      );
    } finally {
      setBusy(false);
    }
  }

  function attachAudio(asset: AudioAsset) {
    const current = currentPayload();
    const audioAssetIds = Array.isArray(current.audioAssetIds)
      ? current.audioAssetIds.filter(
          (id): id is string => typeof id === "string",
        )
      : [];
    if (audioAssetIds.includes(asset.id)) return;
    setPayloadText(
      JSON.stringify(
        { ...current, audioAssetIds: [...audioAssetIds, asset.id] },
        null,
        2,
      ),
    );
    setMessage("أُضيف الأصل الصوتي إلى المسودة. احفظ النسخة لإتمام الربط.");
  }

  return (
    <section className="content-workspace" aria-label="مساحة تأليف المحتوى">
      <header className="content-heading">
        <div>
          <p className="eyebrow">مسودات خاضعة للتدقيق</p>
          <h3>تأليف المحتوى</h3>
        </div>
        <button
          className="quiet-button"
          type="button"
          disabled={busy}
          onClick={() => void refresh()}
        >
          تحديث القائمة
        </button>
      </header>
      <p className="content-notice">
        المصدر القرآني وبيانات التسجيل وحقوقهما بانتظار اعتماد أصحاب الاختصاص.
        لا يوجد محتوى تجريبي مزروع في الإنتاج، وتبقى كل العناصر هنا مسودات.
      </p>
      <nav className="content-tabs" aria-label="أنواع المحتوى">
        {sections.map((section) => (
          <button
            type="button"
            key={section.type}
            aria-pressed={type === section.type}
            onClick={() => {
              setType(section.type);
              setParentId("");
              setSelectedId("");
            }}
          >
            {section.label}
          </button>
        ))}
      </nav>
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
        {selected?.type === "LESSON" && (
          <aside className="content-panel" aria-label="Audio assets">
            <h4>Audio assets</h4>
            {audioAssets.map((asset) => (
              <button
                key={asset.id}
                type="button"
                onClick={() => attachAudio(asset)}
              >
                Attach {asset.mime} ({Math.round(asset.durationMs / 1000)}s)
              </button>
            ))}
          </aside>
        )}
        <section className="content-panel" aria-labelledby="items-heading">
          <h4 id="items-heading">العناصر المحفوظة</h4>
          {(type === "TOPIC" || type === "LESSON") && (
            <label>
              العنصر الأب
              <select
                value={parentId}
                onChange={(event) => {
                  const nextParentId = event.target.value;
                  setParentId(nextParentId);
                  void refresh(type, "", nextParentId);
                }}
              >
                <option value="">كل العناصر</option>
                {parentChoices.map((item) => (
                  <option key={item.id} value={item.id}>
                    {itemLabel(item)}
                  </option>
                ))}
              </select>
            </label>
          )}
          {items.map((item, index) => (
            <div className="content-row" key={item.id}>
              <button
                className="item-select"
                type="button"
                aria-pressed={selectedId === item.id}
                onClick={() => {
                  setSelectedId(item.id);
                  setPayloadText(
                    JSON.stringify(item.versions[0]?.payload ?? {}, null, 2),
                  );
                }}
              >
                {itemLabel(item)}{" "}
                <small>
                  {stateLabel(item.versions[0]?.state)} · ترتيب{" "}
                  {item.position + 1}
                </small>
              </button>
              <div className="order-buttons">
                <button
                  type="button"
                  aria-label={`تحريك ${itemLabel(item)} للأعلى`}
                  onClick={() => move(index, -1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  aria-label={`تحريك ${itemLabel(item)} للأسفل`}
                  onClick={() => move(index, 1)}
                >
                  ↓
                </button>
              </div>
            </div>
          ))}
          {!items.length && (
            <p>{busy ? "جارٍ التحميل…" : "لا توجد عناصر محفوظة لهذا النوع."}</p>
          )}
          <form
            className="content-form"
            onSubmit={(event) => void create(event)}
          >
            <label>
              اسم المسودة
              <input
                required
                maxLength={500}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
              />
            </label>
            {(type === "TOPIC" || type === "LESSON") && !parentId && (
              <p className="field-note">
                اختر عنصرًا أبًا من القائمة قبل إنشاء هذا العنصر.
              </p>
            )}
            <button
              className="primary-button"
              disabled={
                busy || ((type === "TOPIC" || type === "LESSON") && !parentId)
              }
              type="submit"
            >
              إنشاء مسودة
            </button>
          </form>
          {selected?.type === "LESSON" && (
            <fieldset className="content-form">
              <legend>أداة نطاق تعليق التجويد</legend>
              <label>
                الآية المستوردة
                <select
                  value={verseId}
                  onChange={(event) => setVerseId(event.target.value)}
                >
                  <option value="">اختر آية</option>
                  {verses.map((verse) => (
                    <option key={verse.id} value={verse.id}>
                      {verse.surahNameAr} · {verse.ayahNo}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                حكم التجويد
                <select
                  value={ruleId}
                  onChange={(event) => setRuleId(event.target.value)}
                >
                  <option value="">اختر حكمًا</option>
                  {rules.map((rule) => (
                    <option key={rule.id} value={rule.id}>
                      {itemLabel(rule)}
                    </option>
                  ))}
                </select>
              </label>
              <div className="span-fields">
                <label>
                  بداية النطاق (code point)
                  <input
                    type="number"
                    min="0"
                    value={spanStart}
                    onChange={(event) => setSpanStart(event.target.value)}
                  />
                </label>
                <label>
                  نهاية النطاق (code point)
                  <input
                    type="number"
                    min="1"
                    value={spanEnd}
                    onChange={(event) => setSpanEnd(event.target.value)}
                  />
                </label>
              </div>
              <label>
                شرح التعليق
                <input
                  value={explanation}
                  onChange={(event) => setExplanation(event.target.value)}
                />
              </label>
              <button type="button" onClick={addAnnotation}>
                إضافة تعليق إلى المسودة
              </button>
            </fieldset>
          )}
          {selected?.type === "RECITER" && selected.reciter?.id && (
            <form
              className="content-form"
              onSubmit={(event) => void uploadAudio(event)}
            >
              <h5>رفع تسجيل بشري خاص</h5>
              <label>
                ملف M4A
                <input
                  type="file"
                  accept=".m4a,audio/mp4"
                  required
                  onChange={(event) =>
                    setAudioFile(event.target.files?.[0] ?? null)
                  }
                />
              </label>
              <label>
                المصدر
                <input
                  required
                  value={audioSource}
                  onChange={(event) => setAudioSource(event.target.value)}
                />
              </label>
              <label>
                مرجع الحقوق
                <input
                  required
                  value={rightsRef}
                  onChange={(event) => setRightsRef(event.target.value)}
                />
              </label>
              <button
                className="primary-button"
                disabled={busy || !audioFile}
                type="submit"
              >
                رفع ملف صوتي
              </button>
            </form>
          )}
        </section>
        <section className="content-panel" aria-labelledby="editor-heading">
          <h4 id="editor-heading">محرر النسخة</h4>
          {selected ? (
            <>
              <p>
                النسخة {selected.versions[0]?.number ?? 1} · الحالة:{" "}
                <span
                  className={`status-badge status-${(selected.versions[0]?.state ?? "DRAFT").toLowerCase()}`}
                >
                  {stateLabel(selected.versions[0]?.state)}
                </span>{" "}
                · قفل {selected.versions[0]?.lockVersion ?? 1}
              </p>
              <form onSubmit={(event) => void save(event)}>
                <label>
                  بيانات النسخة (JSON)
                  <textarea
                    aria-label="بيانات النسخة JSON"
                    dir="ltr"
                    rows={14}
                    disabled={selected.versions[0]?.state !== "DRAFT"}
                    value={payloadText}
                    onChange={(event) => setPayloadText(event.target.value)}
                  />
                </label>
                {selected.versions[0]?.state === "DRAFT" ? (
                  <div className="workflow-actions">
                    <button
                      className="primary-button"
                      disabled={busy}
                      type="submit"
                    >
                      حفظ التعديلات
                    </button>
                    <button
                      className="quiet-button"
                      disabled={busy}
                      type="button"
                      onClick={() =>
                        void submitForReview(selected.versions[0]?.id ?? "")
                      }
                    >
                      إرسال للمراجعة
                    </button>
                  </div>
                ) : (
                  <p className="field-note">
                    النسخة المرسلة أو المعتمدة غير قابلة للتعديل. أنشئ مسودة
                    جديدة للتغييرات.
                  </p>
                )}
              </form>
              {selected.type === "LESSON" && (
                <>
                  <h5>مرجع آية مستوردة</h5>
                  {verses.length ? (
                    <ul className="verse-picker">
                      {verses.map((verse) => (
                        <li key={verse.id}>
                          <span>
                            {verse.surahNameAr} · {verse.ayahNo}
                          </span>
                          <button
                            type="button"
                            onClick={() => void addVerse(verse)}
                          >
                            إضافة مرجع
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p>لا توجد آيات مستوردة. لن يُكتب نص آية يدويًا.</p>
                  )}
                </>
              )}
            </>
          ) : (
            <p>اختر عنصرًا لعرض نسخته وتعديلها.</p>
          )}
        </section>
      </div>
    </section>
  );
}
