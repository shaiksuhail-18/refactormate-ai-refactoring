import type {
  AIStatus,
  AITestResult,
  AppPreferences,
  CodeSessionDetail,
  CodeSessionSummary,
  DashboardSummary,
  DiffStats,
  FileUploadResponse,
  Project,
  SupportedLanguage,
} from "../types";

const API_BASE = import.meta.env.VITE_API_URL || "/api";
const CLIENT_ID_STORAGE_KEY = "refactormate_client_id";

export class ApiError extends Error {
  status: number;
  code?: string;
  aiStatus?: AIStatus;

  constructor(message: string, status: number, code?: string, aiStatus?: AIStatus) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.aiStatus = aiStatus;
  }
}

export function getAnonymousClientId(): string {
  let id = localStorage.getItem(CLIENT_ID_STORAGE_KEY);
  if (!id || !/^[a-zA-Z0-9_-]{3,64}$/.test(id)) {
    const raw =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `ws-${Math.random().toString(36).slice(2, 12)}`;
    id = `rm-${raw.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32)}`;
    localStorage.setItem(CLIENT_ID_STORAGE_KEY, id);
  }
  return id;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  headers.set("X-Client-Id", getAnonymousClientId());

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError(
      "Cannot reach the RefactorMate backend API. Confirm the FastAPI server is running on port 8000.",
      0,
      "NETWORK_ERROR"
    );
  }

  const contentType = response.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");
  const body = isJson ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    let code: string | undefined;
    let aiStatus: AIStatus | undefined;

    if (body && typeof body === "object") {
      const detail = (body as { detail?: unknown }).detail;
      if (typeof detail === "string") {
        message = detail;
      } else if (Array.isArray(detail) && detail.length > 0) {
        const first = detail[0] as { msg?: string };
        message = first?.msg || message;
      } else if (detail && typeof detail === "object") {
        const obj = detail as { message?: string; code?: string; ai_status?: AIStatus };
        message = obj.message || message;
        code = obj.code;
        aiStatus = obj.ai_status;
      }
    }

    throw new ApiError(message, response.status, code, aiStatus);
  }

  return body as T;
}

export const api = {
  // Health & AI
  getHealth: () => request<{ status: string; database: string }>("/health"),
  getAiStatus: () => request<AIStatus>("/ai/status"),
  testAiConnection: () => request<AITestResult>("/ai/test", { method: "POST" }),

  // Application Preferences (anonymous, zero personal info)
  getPreferences: () => request<AppPreferences>("/preferences"),
  updatePreferences: (data: {
    theme_preference?: string;
    preferred_language?: string;
    preferred_ai_provider?: string;
    preferred_ai_model?: string;
  }) =>
    request<AppPreferences>("/preferences", {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  // Dashboard
  getDashboard: () => request<DashboardSummary>("/dashboard/summary"),

  // Projects
  listProjects: () => request<Project[]>("/projects"),
  createProject: (data: {
    name: string;
    description: string;
    primary_language: SupportedLanguage;
  }) =>
    request<Project>("/projects", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  deleteProject: (projectId: number) =>
    request<{ message: string }>(`/projects/${projectId}`, { method: "DELETE" }),

  // Code Operations
  uploadCodeFile: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<FileUploadResponse>("/code/upload", {
      method: "POST",
      body: form,
    });
  },

  analyzeCode: (data: {
    code: string;
    language: SupportedLanguage;
    title?: string;
    filename?: string;
    project_id?: number | null;
    session_id?: number | null;
    focus_goals?: string;
  }) =>
    request<CodeSessionDetail>("/code/analyze", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  refactorCode: (data: {
    code: string;
    language: SupportedLanguage;
    title?: string;
    filename?: string;
    project_id?: number | null;
    session_id?: number | null;
    focus_goals?: string;
  }) =>
    request<CodeSessionDetail>("/code/refactor", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  computeDiff: (original_code: string, refactored_code: string) =>
    request<DiffStats>("/code/diff", {
      method: "POST",
      body: JSON.stringify({ original_code, refactored_code }),
    }),

  // History
  listHistory: (params?: {
    q?: string;
    language?: string;
    project_id?: number;
    status?: string;
  }) => {
    const query = new URLSearchParams();
    if (params?.q) query.set("q", params.q);
    if (params?.language) query.set("language", params.language);
    if (params?.project_id) query.set("project_id", String(params.project_id));
    if (params?.status) query.set("status", params.status);
    const qs = query.toString();
    return request<CodeSessionSummary[]>(`/history${qs ? `?${qs}` : ""}`);
  },

  getSessionDetail: (sessionId: number) =>
    request<CodeSessionDetail>(`/history/${sessionId}`),

  deleteSession: (sessionId: number) =>
    request<{ message: string }>(`/history/${sessionId}`, { method: "DELETE" }),
};
