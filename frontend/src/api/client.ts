import { workspaceId } from "../lib/workspace";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public detail: string | null = null,
  ) {
    super(message);
  }
}

/** Base URL of the API. Same origin by default (`/api`), overridable for split deployments. */
const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "") + "/api";

function requestHeaders(json: boolean): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: json ? "application/json" : "*/*",
    "X-Workspace-Id": workspaceId(),
  };
  if (json) {
    headers["Content-Type"] = "application/json";
  }
  return headers;
}

/** The server's `detail` when it is a plain message (409 / 400 / 403 / 404), else null. */
async function errorDetail(response: Response): Promise<string | null> {
  try {
    const body = (await response.json()) as { detail?: unknown };
    return typeof body.detail === "string" ? body.detail : null;
  } catch {
    return null;
  }
}

async function send(method: string, path: string, body: unknown): Promise<Response> {
  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers: requestHeaders(body !== undefined),
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    const detail = await errorDetail(response);
    throw new ApiError(response.status, detail ?? `${response.status} ${response.statusText}`, detail);
  }
  return response;
}

export async function apiGet<T>(path: string): Promise<T> {
  return (await (await send("GET", path, undefined)).json()) as T;
}

export async function apiPost<T>(path: string, body?: unknown): Promise<T> {
  return (await (await send("POST", path, body ?? {})).json()) as T;
}

export async function apiPut<T>(path: string, body: unknown): Promise<T> {
  return (await (await send("PUT", path, body)).json()) as T;
}

export async function apiGetText(path: string): Promise<string> {
  return (await send("GET", path, undefined)).text();
}

export interface HealthResponse {
  status: "ok";
  version: string;
  database: "ok" | "unavailable";
  storage?: "postgresql" | "sqlite" | "sqlite-ephemeral";
}

export interface CurrentUser {
  user_id: string;
  name: string;
  email: string | null;
  roles: string[];
  auth_mode: "workspace" | "anonymous";
}

/** A file download (export): the body as a Blob plus the server's suggested filename. */
export async function apiGetFile(path: string): Promise<{ blob: Blob; filename: string | null }> {
  const response = await send("GET", path, undefined);
  const disposition = response.headers.get("Content-Disposition") ?? "";
  const match = /filename="([^"]+)"/.exec(disposition);
  return { blob: await response.blob(), filename: match ? match[1] : null };
}
