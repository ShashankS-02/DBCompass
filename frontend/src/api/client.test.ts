import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, apiGet, apiPost } from "./client";

function mockFetch(status: number, body: unknown) {
  const fetchMock = vi
    .fn()
    .mockResolvedValue(new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("api client", () => {
  it("sends the workspace header on every call", async () => {
    const fetchMock = mockFetch(200, { ok: true });
    await apiGet("/health");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/health");
    expect((init.headers as Record<string, string>)["X-Workspace-Id"]).toMatch(/.{8,}/);
  });

  it("posts JSON bodies", async () => {
    const fetchMock = mockFetch(201, { id: "a" });
    await expect(apiPost("/assessments", { answers: {} })).resolves.toEqual({ id: "a" });
    const [, init] = fetchMock.mock.calls[0];
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body as string)).toEqual({ answers: {} });
  });

  it("turns error responses into ApiError with the server's detail", async () => {
    mockFetch(404, { detail: "Assessment not found" });
    const error = await apiGet("/assessments/x").catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(404);
    expect((error as ApiError).message).toBe("Assessment not found");
  });
});
