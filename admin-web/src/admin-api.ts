export type AdminPermission =
  "admin.content-access" | "admin.role-management" | "admin.audit-read";

export type AdminSession = {
  userId: string;
  roles: string[];
  permissions: AdminPermission[];
};

type AccessReply = {
  accessToken: string;
  accessExpiresAt: string;
  csrfToken: string;
};

export class AdminApiError extends Error {
  constructor(
    readonly status: number,
    readonly code?: string,
  ) {
    super(code ?? `HTTP_${status}`);
  }
}

export class AdminSessionExpiredError extends Error {
  constructor() {
    super("The administrator session has expired.");
  }
}

export interface AdminApi {
  restore(): Promise<AdminSession | null>;
  login(email: string, password: string): Promise<AdminSession>;
  currentSession(): Promise<AdminSession>;
  logout(): Promise<void>;
}

export type ContentType =
  | "STAGE"
  | "TOPIC"
  | "LESSON"
  | "TAJWEED_RULE"
  | "DICTIONARY_ENTRY"
  | "DISCLAIMER"
  | "RECITER";

export type ContentItem = {
  id: string;
  type: ContentType;
  parentId: string | null;
  position: number;
  hiddenAt: string | null;
  reciter?: { id: string; nameAr: string } | null;
  versions: Array<{
    id: string;
    number: number;
    state: string;
    lockVersion: number;
    payload: Record<string, unknown>;
  }>;
};

export type ImportedVerse = {
  id: string;
  surahNo: number;
  surahNameAr: string;
  ayahNo: number;
  text: string;
  textSha256: string;
};

export type AudioAsset = {
  id: string;
  reciterId: string;
  bytes: number;
  durationMs: number;
  mime: string;
  sha256: string;
  source: string;
  rightsRef: string;
};

export interface ContentAdminApi {
  listItems(type?: ContentType, parentId?: string): Promise<ContentItem[]>;
  createItem(input: {
    type: ContentType;
    parentId?: string;
    position: number;
    payload: Record<string, unknown>;
  }): Promise<ContentItem>;
  updateVersion(
    versionId: string,
    lockVersion: number,
    payload: Record<string, unknown>,
  ): Promise<ContentItem["versions"][number]>;
  reorder(
    parentId: string | undefined,
    items: Array<{ id: string; position: number }>,
  ): Promise<ContentItem[]>;
  listVerses(): Promise<ImportedVerse[]>;
  listAudio(): Promise<AudioAsset[]>;
  uploadAudio(input: {
    file: File;
    reciterId: string;
    source: string;
    rightsRef: string;
  }): Promise<unknown>;
}

const configuredBase = import.meta.env.VITE_API_BASE_URL as string | undefined;
const API_BASE = (configuredBase ?? "http://localhost:3000/api/v1/").replace(
  /\/?$/,
  "/",
);

export class AdminApiClient implements AdminApi {
  private accessToken: string | null = null;
  private csrfToken: string | null = null;
  private restoreInFlight: Promise<AdminSession | null> | null = null;

  restore(): Promise<AdminSession | null> {
    if (this.restoreInFlight) return this.restoreInFlight;
    this.restoreInFlight = this.restoreSession();
    return this.restoreInFlight.finally(() => {
      this.restoreInFlight = null;
    });
  }

  async login(email: string, password: string): Promise<AdminSession> {
    await this.obtainCsrfToken();
    const reply = await this.post<AccessReply>("auth/web/login", {
      email,
      password,
    });
    this.saveAccessReply(reply);
    return this.fetchSessionWithRefresh();
  }

  async currentSession(): Promise<AdminSession> {
    if (!this.accessToken) throw new AdminSessionExpiredError();
    try {
      return await this.fetchSession();
    } catch (error) {
      if (!(error instanceof AdminApiError) || error.status !== 401)
        throw error;
      try {
        await this.rotateRefreshCookie();
      } catch (refreshError) {
        this.accessToken = null;
        if (
          refreshError instanceof AdminApiError &&
          (refreshError.status === 401 || refreshError.status === 403)
        ) {
          throw new AdminSessionExpiredError();
        }
        throw refreshError;
      }
      return this.fetchSession();
    }
  }

  async logout(): Promise<void> {
    await this.obtainCsrfToken();
    try {
      await this.post<unknown>("auth/web/logout", undefined, true);
    } finally {
      this.accessToken = null;
      this.csrfToken = null;
    }
  }

  async listItems(
    type?: ContentType,
    parentId?: string,
  ): Promise<ContentItem[]> {
    const query = new URLSearchParams();
    if (type) query.set("type", type);
    if (parentId) query.set("parentId", parentId);
    return this.authorizedRequest(
      `admin/items${query.size ? `?${query}` : ""}`,
    );
  }

  async createItem(input: {
    type: ContentType;
    parentId?: string;
    position: number;
    payload: Record<string, unknown>;
  }): Promise<ContentItem> {
    return this.authorizedRequest("admin/items", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  async updateVersion(
    versionId: string,
    lockVersion: number,
    payload: Record<string, unknown>,
  ) {
    return this.authorizedRequest<ContentItem["versions"][number]>(
      `admin/versions/${versionId}`,
      {
        method: "PATCH",
        body: JSON.stringify({ lockVersion, payload }),
      },
    );
  }

  async reorder(
    parentId: string | undefined,
    items: Array<{ id: string; position: number }>,
  ) {
    return this.authorizedRequest<ContentItem[]>("admin/items/reorder", {
      method: "POST",
      body: JSON.stringify({ ...(parentId ? { parentId } : {}), items }),
    });
  }

  async listVerses(): Promise<ImportedVerse[]> {
    return this.authorizedRequest("admin/verses");
  }

  async listAudio(): Promise<AudioAsset[]> {
    return this.authorizedRequest("admin/audio");
  }

  async uploadAudio(input: {
    file: File;
    reciterId: string;
    source: string;
    rightsRef: string;
  }) {
    const form = new FormData();
    form.set("file", input.file);
    form.set("reciterId", input.reciterId);
    form.set("source", input.source);
    form.set("rightsRef", input.rightsRef);
    return this.authorizedRequest("admin/audio", {
      method: "POST",
      body: form,
    });
  }

  private async restoreSession(): Promise<AdminSession | null> {
    await this.obtainCsrfToken();
    try {
      await this.rotateRefreshCookie();
    } catch (error) {
      this.accessToken = null;
      if (error instanceof AdminApiError && error.status === 401) return null;
      throw error;
    }
    return this.fetchSessionWithRefresh();
  }

  private async fetchSessionWithRefresh(): Promise<AdminSession> {
    try {
      return await this.fetchSession();
    } catch (error) {
      if (!(error instanceof AdminApiError) || error.status !== 401)
        throw error;
      await this.rotateRefreshCookie();
      return this.fetchSession();
    }
  }

  private async fetchSession(): Promise<AdminSession> {
    const response = await fetch(`${API_BASE}admin/session`, {
      credentials: "include",
      headers: { Authorization: `Bearer ${this.accessToken}` },
    });
    return this.readResponse<AdminSession>(response);
  }

  private async rotateRefreshCookie(): Promise<void> {
    await this.obtainCsrfToken();
    const reply = await this.post<AccessReply>(
      "auth/web/refresh",
      undefined,
      true,
    );
    this.saveAccessReply(reply);
  }

  private async obtainCsrfToken(): Promise<void> {
    if (this.csrfToken) return;
    const response = await fetch(`${API_BASE}auth/web/csrf`, {
      credentials: "include",
      cache: "no-store",
    });
    const reply = await this.readResponse<{ csrfToken: string }>(response);
    this.csrfToken = reply.csrfToken;
  }

  private async post<T>(
    path: string,
    body?: unknown,
    includeCsrf = false,
  ): Promise<T> {
    const headers = new Headers({ "Content-Type": "application/json" });
    if (includeCsrf || path.endsWith("/login")) {
      if (!this.csrfToken) throw new Error("CSRF token is not available.");
      headers.set("X-CSRF-Token", this.csrfToken);
    }
    const response = await fetch(`${API_BASE}${path}`, {
      method: "POST",
      credentials: "include",
      headers,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    return this.readResponse<T>(response);
  }

  private async readResponse<T>(response: Response): Promise<T> {
    const body = response.status === 204 ? undefined : await response.json();
    if (!response.ok) {
      const code =
        body && typeof body === "object" && "code" in body
          ? String(body.code)
          : undefined;
      throw new AdminApiError(response.status, code);
    }
    if (body && typeof body === "object" && "csrfToken" in body) {
      this.csrfToken = String(body.csrfToken);
    }
    return body as T;
  }

  private async authorizedRequest<T>(
    path: string,
    init: RequestInit = {},
  ): Promise<T> {
    if (!this.accessToken) throw new AdminSessionExpiredError();
    const send = () =>
      fetch(`${API_BASE}${path}`, {
        ...init,
        credentials: "include",
        headers: {
          ...(init.body instanceof FormData
            ? {}
            : { "Content-Type": "application/json" }),
          ...init.headers,
          Authorization: `Bearer ${this.accessToken}`,
        },
      });
    let response = await send();
    if (response.status === 401) {
      await this.rotateRefreshCookie();
      response = await send();
    }
    return this.readResponse<T>(response);
  }

  private saveAccessReply(reply: AccessReply): void {
    this.accessToken = reply.accessToken;
    this.csrfToken = reply.csrfToken;
  }
}

export const adminApi = new AdminApiClient();
