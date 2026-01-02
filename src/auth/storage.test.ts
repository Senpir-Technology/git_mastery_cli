import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import fs from "fs";
import os from "os";
import path from "path";

describe("auth storage", () => {
  let tmpHome: string;
  const originalHome = process.env.HOME;

  beforeEach(async () => {
    tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), "gitmastery-home-"));
    process.env.HOME = tmpHome;
    process.env.GITMASTERY_API_URL = "";
    process.env.GITMASTERY_FRONTEND_URL = "";
    vi.resetModules();
  });

  afterEach(() => {
    process.env.HOME = originalHome;
  });

  it("stores and clears auth while retaining configured URLs", async () => {
    const storage = await import("./storage");

    storage.setStoredApiUrl("http://example.test/api");
    storage.setStoredFrontendUrl("http://example.test");

    storage.setAuthData({
      token: "t",
      userId: "u",
      email: "e@example.test",
      expiresAt: Date.now() + 60_000,
    });

    expect(storage.isAuthenticated()).toBe(true);
    expect(storage.getAuthToken()).toBe("t");
    expect(storage.getUserId()).toBe("u");
    expect(storage.getEmail()).toBe("e@example.test");

    storage.clearAuthData();
    expect(storage.isAuthenticated()).toBe(false);
    expect(storage.getStoredApiUrl()).toBe("http://example.test/api");
    expect(storage.getStoredFrontendUrl()).toBe("http://example.test");
  });
});
