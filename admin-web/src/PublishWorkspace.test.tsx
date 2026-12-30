import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AdminApiError } from "./admin-api";
import type {
  ContentAdminApi,
  PublishQueueEntry,
  VersionDetail,
} from "./admin-api";
import { PublishWorkspace } from "./PublishWorkspace";

afterEach(cleanup);

const versionId = "00000000-0000-4000-8000-000000000101";
const itemId = "00000000-0000-4000-8000-000000000201";

const queueEntry: PublishQueueEntry = {
  id: versionId,
  itemId,
  number: 2,
  state: "APPROVED",
  lockVersion: 4,
  contentHash: "a".repeat(64),
  updatedAt: "2026-12-30T10:00:00.000Z",
  item: {
    id: itemId,
    type: "LESSON",
    parentId: "00000000-0000-4000-8000-000000000301",
    position: 1,
    publishedVersionId: "00000000-0000-4000-8000-000000000102",
    hiddenAt: null,
  },
  author: { id: "admin-1", email: "admin@example.test" },
};

const detail: VersionDetail = {
  version: {
    id: versionId,
    itemId,
    number: 2,
    state: "APPROVED",
    lockVersion: 4,
    payload: { titleAr: "Synthetic approved lesson" },
    contentHash: "a".repeat(64),
    authorId: "admin-1",
    createdAt: "2026-12-30T09:00:00.000Z",
    updatedAt: "2026-12-30T10:00:00.000Z",
  },
  item: {
    id: itemId,
    type: "LESSON",
    parentId: "00000000-0000-4000-8000-000000000301",
    position: 1,
    publishedVersionId: "00000000-0000-4000-8000-000000000102",
    hiddenAt: null,
  },
  author: { id: "admin-1", email: "admin@example.test" },
  completeness: {
    itemId,
    versionId,
    complete: true,
    missingFields: [],
  },
  references: { verses: [], rules: [], audio: [] },
  publishedVersion: null,
  changes: [],
  reviewRecords: [],
};

function fakeApi(overrides: Partial<ContentAdminApi> = {}) {
  const listPublishQueue = vi.fn().mockResolvedValue([queueEntry]);
  const getVersionDetail = vi.fn().mockResolvedValue(detail);
  const publishVersion = vi.fn().mockResolvedValue({
    item: {
      ...queueEntry.item,
      publishedVersionId: versionId,
      visibilityRevision: 2,
    },
    version: {
      id: versionId,
      itemId,
      number: 2,
      state: "PUBLISHED",
      contentHash: "a".repeat(64),
      lockVersion: 5,
      updatedAt: "2026-12-30T10:05:00.000Z",
    },
    idempotent: false,
    reactivated: false,
  });
  const api = {
    listPublishQueue,
    getVersionDetail,
    publishVersion,
    ...overrides,
  } as unknown as ContentAdminApi;
  return { api, listPublishQueue, getVersionDetail, publishVersion };
}

describe("PublishWorkspace", () => {
  it("US-056-AC2 US-057-AC1 shows pending state and publishes only after server confirmation", async () => {
    let resolvePublish: (value: unknown) => void = () => undefined;
    const pendingPublish = new Promise((resolve) => {
      resolvePublish = resolve;
    });
    const { api, listPublishQueue } = fakeApi({
      publishVersion: vi.fn().mockReturnValue(pendingPublish),
    } as unknown as Partial<ContentAdminApi>);
    const publishVersion = api.publishVersion as ReturnType<typeof vi.fn>;
    listPublishQueue
      .mockResolvedValueOnce([queueEntry])
      .mockResolvedValueOnce([]);

    render(<PublishWorkspace api={api} />);
    fireEvent.click(
      await screen.findByRole("button", { name: /admin@example\.test/ }),
    );
    const publishButton = await screen.findByRole("button", {
      name: "نشر النسخة",
    });
    fireEvent.click(publishButton);

    const pendingButton = await screen.findByRole("button", {
      name: "جارٍ النشر…",
    });
    expect(pendingButton).toBeDisabled();
    expect(publishVersion).toHaveBeenCalledWith(versionId);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    resolvePublish({
      item: {
        ...queueEntry.item,
        publishedVersionId: versionId,
        visibilityRevision: 2,
      },
      version: {
        id: versionId,
        itemId,
        number: 2,
        state: "PUBLISHED",
        contentHash: "a".repeat(64),
        lockVersion: 5,
        updatedAt: "2026-12-30T10:05:00.000Z",
      },
      idempotent: false,
      reactivated: false,
    });

    expect(await screen.findByRole("status")).toHaveTextContent(
      "نُشرت النسخة 2",
    );
    await waitFor(() =>
      expect(
        screen.getByText("لا توجد نسخ معتمدة بانتظار النشر."),
      ).toBeInTheDocument(),
    );
  });

  it("shows publish check failures and never claims publication on failure", async () => {
    const { api } = fakeApi({
      publishVersion: vi.fn().mockRejectedValue(
        new AdminApiError(422, "PUBLISH_CHECKS_FAILED", {
          failedChecks: [
            {
              check: "non-withdrawn-audio",
              message: "A referenced audio asset has been withdrawn.",
            },
          ],
        }),
      ),
    } as unknown as Partial<ContentAdminApi>);

    render(<PublishWorkspace api={api} />);
    fireEvent.click(
      await screen.findByRole("button", { name: /admin@example\.test/ }),
    );
    fireEvent.click(await screen.findByRole("button", { name: "نشر النسخة" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("فشل فحص النشر");
    expect(alert).toHaveTextContent(
      "A referenced audio asset has been withdrawn.",
    );
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(api.publishVersion).toHaveBeenCalledWith(versionId);
    // The version stays in the queue because the server rejected the publish.
    expect(
      screen.getByRole("button", {
        name: /Synthetic approved lesson|admin@example\.test/,
      }),
    ).toBeInTheDocument();
  });

  it("shows clear messages for mismatch, unapproved and reactivation failures", async () => {
    for (const [code, expected] of [
      [
        "CONTENT_HASH_MISMATCH",
        "تغيّر محتوى النسخة بعد الاعتماد. يجب مراجعتها واعتمادها من جديد.",
      ],
      ["CONTENT_NOT_APPROVED", "النسخة ليست معتمدة للنشر."],
      [
        "REACTIVATION_APPROVAL_REQUIRED",
        "إعادة إظهار المحتوى المخفي تتطلب مراجعة واعتمادًا جديدين.",
      ],
    ] as const) {
      const { api } = fakeApi({
        publishVersion: vi.fn().mockRejectedValue(new AdminApiError(409, code)),
      } as unknown as Partial<ContentAdminApi>);
      const { unmount } = render(<PublishWorkspace api={api} />);
      fireEvent.click(
        await screen.findByRole("button", { name: /admin@example\.test/ }),
      );
      fireEvent.click(
        await screen.findByRole("button", { name: "نشر النسخة" }),
      );
      expect(await screen.findByRole("alert")).toHaveTextContent(expected);
      unmount();
    }
  });

  it("shows an error when the publish queue cannot load", async () => {
    const { api } = fakeApi({
      listPublishQueue: vi.fn().mockRejectedValue(new Error("offline")),
    } as unknown as Partial<ContentAdminApi>);
    render(<PublishWorkspace api={api} />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "تعذّر تحميل قائمة النشر",
    );
  });
});
