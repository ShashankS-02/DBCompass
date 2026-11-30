import { describe, expect, it } from "vitest";
import { resetWorkspace, workspaceId } from "./workspace";

describe("workspaceId", () => {
  it("creates an id once and then reuses it", () => {
    const first = workspaceId();
    expect(first).toMatch(/^[A-Za-z0-9_-]{8,64}$/);
    expect(workspaceId()).toBe(first);
  });

  it("starts a fresh workspace after a reset", () => {
    const first = workspaceId();
    resetWorkspace();
    expect(workspaceId()).not.toBe(first);
  });
});
