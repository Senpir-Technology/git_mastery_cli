import { execAsync } from "../runner";
import type { ExerciseCheckResult, ExerciseContent } from "../types";

export async function outputCheck(
  lessonId: string,
  content: ExerciseContent,
  options?: { command?: string; expectedOutput?: string; expectedPattern?: string }
): Promise<ExerciseCheckResult> {
  const command = options?.command || content.command;
  const expectedOutput = options?.expectedOutput || content.expectedOutput;
  const expectedPattern = options?.expectedPattern || content.expectedPattern;

  if (!command) {
    return {
      name: "Output Check",
      passed: false,
      error: "No command specified for output check",
    };
  }

  if (!expectedOutput && !expectedPattern) {
    return {
      name: "Output Check",
      passed: false,
      error: "No expected output or pattern specified",
    };
  }

  try {
    const { stdout, stderr } = await execAsync(command, { cwd: process.cwd() });
    const rawOutput = (stdout || stderr || "").replace(/\r\n/g, "\n");
    const actualOutput = rawOutput.trim();
    const normalizedActual = actualOutput.toLowerCase();
    const normalizedExpected = (expectedOutput || "").trim().toLowerCase();

    let passed = false;
    let message = "";

    if (expectedPattern) {
      // Use regex pattern matching
      try {
        const regex = new RegExp(expectedPattern, "i");
        // Some patterns are authored against trimmed output (single-line commands),
        // others explicitly require a trailing \n. Accept either.
        passed = regex.test(rawOutput) || regex.test(actualOutput);
        message = passed
          ? "Output matches expected pattern"
          : `Output does not match pattern: ${expectedPattern}`;
      } catch (error) {
        // Invalid regex, fall back to exact match
        passed = normalizedActual === normalizedExpected;
        message = passed ? "Output matches expected" : "Output does not match expected";
      }
    } else {
      // Exact match (case-insensitive)
      passed = normalizedActual === normalizedExpected;
      message = passed ? "Output matches expected" : "Output does not match expected";
    }

    return {
      name: "Output Validation",
      passed,
      message,
      output: actualOutput,
      error: passed
        ? undefined
        : `Expected: "${expectedOutput || expectedPattern}", Got: "${actualOutput}"`,
    };
  } catch (error: any) {
    return {
      name: "Output Validation",
      passed: false,
      message: "Failed to execute command for output check",
      error: error.message || "Command execution failed",
      output: error.stdout || error.stderr || "",
    };
  }
}
