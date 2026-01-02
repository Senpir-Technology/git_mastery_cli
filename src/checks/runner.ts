import { exec } from "child_process";
import { promisify } from "util";
import { existsSync, readFileSync } from "fs";
import path from "path";
import type { ExerciseCheckResult, ExerciseContent } from "./types";
import { commandCheck } from "./checks/command";
import { outputCheck } from "./checks/output";
import { fileCheck } from "./checks/file";
import { gitCheck } from "./checks/git";

const execAsync = promisify(exec);

export type CheckProgressEvent =
  | { type: "start"; name: string }
  | { type: "finish"; result: ExerciseCheckResult };

export async function runExerciseChecks(
  lessonId: string,
  content: ExerciseContent,
  onProgress?: (event: CheckProgressEvent) => void,
  options?: { stopOnFailure?: boolean }
): Promise<ExerciseCheckResult[]> {
  const results: ExerciseCheckResult[] = [];
  const stopOnFailure = options?.stopOnFailure !== false;

  // If custom checks are defined, use them
  if (content.checks && content.checks.length > 0) {
    for (const checkConfig of content.checks) {
      const displayName =
        typeof (checkConfig as any).name === "string" ? (checkConfig as any).name : undefined;

      onProgress?.({ type: "start", name: displayName || `Check: ${checkConfig.type}` });

      const checkResult = await runCustomCheck(checkConfig, lessonId, content);
      if (displayName) {
        checkResult.name = displayName;
      }

      onProgress?.({ type: "finish", result: checkResult });
      results.push(checkResult);

      if (stopOnFailure && !checkResult.passed) {
        break;
      }
    }
  } else {
    // Run default checks based on content
    if (content.command) {
      onProgress?.({ type: "start", name: "Command Execution" });
      const r = await commandCheck(lessonId, content);
      onProgress?.({ type: "finish", result: r });
      results.push(r);

      if (stopOnFailure && !r.passed) {
        return results;
      }
    }
    if (content.expectedOutput || content.expectedPattern) {
      onProgress?.({ type: "start", name: "Output Validation" });
      const r = await outputCheck(lessonId, content);
      onProgress?.({ type: "finish", result: r });
      results.push(r);

      if (stopOnFailure && !r.passed) {
        return results;
      }
    }
    // Always run Git check if in a Git repository
    onProgress?.({ type: "start", name: "Git Repository Check" });
    const r = await gitCheck(lessonId, content);
    onProgress?.({ type: "finish", result: r });
    results.push(r);

    if (stopOnFailure && !r.passed) {
      return results;
    }
  }

  return results;
}

async function runCustomCheck(
  checkConfig: { type: string; [key: string]: any },
  lessonId: string,
  content: ExerciseContent
): Promise<ExerciseCheckResult> {
  const { type, ...options } = checkConfig;

  switch (type) {
    case "command":
      return commandCheck(lessonId, content, options);
    case "output":
      return outputCheck(lessonId, content, options);
    case "file":
      return fileCheck(lessonId, content, options);
    case "git":
      return gitCheck(lessonId, content, options);
    default:
      return {
        name: `Unknown check: ${type}`,
        passed: false,
        error: `Unknown check type: ${type}`,
      };
  }
}

export { execAsync };
