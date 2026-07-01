declare namespace DailyBloomPreview {
  type EndpointKey =
    | "health"
    | "state"
    | "backup"
    | "feedback"
    | "feedbackExport"
    | "feedbackSubmit"
    | "entry"
    | "deleteEntry"
    | "draft"
    | "draftPreview"
    | "deleteDraft"
    | "history"
    | "publish"
    | "unpublish"
    | "like"
    | "comment"
    | "settings"
    | "backupPreview"
    | "backupImport"
    | "feedbackClear"
    | "seed"
    | "seedWilted"
    | "reset";

  type ApiPath =
    | "/api/health"
    | "/api/state"
    | "/api/backup"
    | "/api/feedback"
    | "/api/feedback/export"
    | "/api/feedback/submit"
    | "/api/entry"
    | "/api/entry/delete"
    | "/api/draft"
    | "/api/draft-preview"
    | "/api/draft/delete"
    | "/api/history"
    | "/api/publish"
    | "/api/unpublish"
    | "/api/like"
    | "/api/comment"
    | "/api/settings"
    | "/api/backup/preview"
    | "/api/backup/import"
    | "/api/feedback/clear"
    | "/api/seed"
    | "/api/seed-wilted"
    | "/api/reset";

  type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };
  type JsonObject = { [key: string]: JsonValue };

  interface RequestOptions {
    baseUrl?: string;
    method?: "GET" | "POST";
    headers?: Record<string, string>;
  }

  interface RequestResult<TData = JsonObject | string> {
    ok: boolean;
    status: number;
    path: ApiPath;
    data: TData;
    response: Response;
  }

  interface HealthResponse extends JsonObject {
    ok: true;
    service: "daily-bloom-browser-preview";
    version: "browser-preview-v1";
    scope: "browser-local-preview";
    localOnly: true;
    formalWechatReady: false;
    today: string;
    stateFile: string;
    counts: {
      entries: number;
      drafts: number;
      storedBlooms: number;
      ownPublicBlooms: number;
    };
    runtime: {
      mode: string;
      cloudEnabled: boolean;
      hasCloudApi: boolean;
    };
    boundary: string;
  }

  interface SnapshotResponse extends JsonObject {
    ok: true;
    snapshot: JsonObject;
  }

  interface BackupResponse extends JsonObject {
    ok: true;
    backupText: string;
    preview: JsonObject;
  }

  interface HistoryResponse extends JsonObject {
    ok: true;
    history: JsonObject;
  }

  interface FeedbackResponse extends JsonObject {
    ok: true;
    feedback: JsonObject;
  }

  interface FeedbackExportResponse extends JsonObject {
    ok: true;
    feedbackText: string;
    preview: JsonObject;
  }

  interface DraftPreviewResponse extends JsonObject {
    ok: true;
    preview: JsonObject;
  }

  interface OkResponse extends JsonObject {
    ok: true;
  }

  interface Client {
    endpoints: Record<EndpointKey, ApiPath>;
    resolvePath(pathOrKey: EndpointKey | ApiPath): ApiPath;
    request<TData = JsonObject | string>(
      pathOrKey: EndpointKey | ApiPath,
      payload?: JsonObject,
      options?: RequestOptions
    ): Promise<RequestResult<TData>>;
    requireOk<TData = JsonObject>(
      pathOrKey: EndpointKey | ApiPath,
      payload?: JsonObject,
      options?: RequestOptions
    ): Promise<TData>;
    getHealth(options?: RequestOptions): Promise<HealthResponse>;
    getState(options?: RequestOptions): Promise<SnapshotResponse>;
    getBackup(options?: RequestOptions): Promise<BackupResponse>;
    getFeedback(options?: RequestOptions): Promise<FeedbackResponse>;
    exportFeedback(options?: RequestOptions): Promise<FeedbackExportResponse>;
    saveEntry(payload: JsonObject, options?: RequestOptions): Promise<SnapshotResponse>;
    deleteEntry(payload: JsonObject, options?: RequestOptions): Promise<SnapshotResponse>;
    saveDraft(payload: JsonObject, options?: RequestOptions): Promise<OkResponse>;
    previewDraft(payload: JsonObject, options?: RequestOptions): Promise<DraftPreviewResponse>;
    deleteDraft(payload: JsonObject, options?: RequestOptions): Promise<SnapshotResponse>;
    getHistory(payload: JsonObject, options?: RequestOptions): Promise<HistoryResponse>;
    publish(payload?: JsonObject, options?: RequestOptions): Promise<SnapshotResponse>;
    unpublish(payload?: JsonObject, options?: RequestOptions): Promise<SnapshotResponse>;
    like(payload: JsonObject, options?: RequestOptions): Promise<SnapshotResponse>;
    comment(payload: JsonObject, options?: RequestOptions): Promise<SnapshotResponse>;
    updateSettings(payload: JsonObject, options?: RequestOptions): Promise<SnapshotResponse>;
    previewBackup(payload: JsonObject, options?: RequestOptions): Promise<DraftPreviewResponse>;
    importBackup(payload: JsonObject, options?: RequestOptions): Promise<SnapshotResponse>;
    submitFeedback(payload: JsonObject, options?: RequestOptions): Promise<SnapshotResponse & FeedbackResponse>;
    clearFeedback(payload?: JsonObject, options?: RequestOptions): Promise<SnapshotResponse & FeedbackResponse>;
    seed(payload?: JsonObject, options?: RequestOptions): Promise<SnapshotResponse>;
    seedWilted(payload?: JsonObject, options?: RequestOptions): Promise<SnapshotResponse>;
    reset(payload?: JsonObject, options?: RequestOptions): Promise<SnapshotResponse>;
  }
}

declare const DailyBloomApi: DailyBloomPreview.Client;

export = DailyBloomApi;
export as namespace DailyBloomApi;

declare global {
  interface Window {
    DailyBloomApi: DailyBloomPreview.Client;
  }
}
