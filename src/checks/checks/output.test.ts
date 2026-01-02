import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../runner", () => ({
  execAsync: vi.fn(),
}));

import { execAsync } from "../runner";
import { outputCheck } from "./output";

describe("outputCheck", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("passes when regex matches raw output with newlines", async () => {
    (execAsync as any).mockResolvedValue({
      stdout: "line1\nline2\n",
      stderr: "",
    });

    const result = await outputCheck("lesson", {
      command: "echo test",
      expectedPattern: "^line1\\nline2\\n?$",
    });

    expect(result.passed).toBe(true);
  });

  it("passes when regex matches trimmed output (common single-line checks)", async () => {
    (execAsync as any).mockResolvedValue({
      stdout: "Hello\n",
      stderr: "",
    });

    const result = await outputCheck("lesson", {
      command: "echo Hello",
      expectedPattern: "^Hello$",
    });

    expect(result.passed).toBe(true);
  });

  it("falls back to exact match when regex is invalid", async () => {
    (execAsync as any).mockResolvedValue({
      stdout: "OK\n",
      stderr: "",
    });

    const result = await outputCheck("lesson", {
      command: "echo OK",
      expectedOutput: "ok",
      expectedPattern: "([",
    });

    expect(result.passed).toBe(true);
  });
});
