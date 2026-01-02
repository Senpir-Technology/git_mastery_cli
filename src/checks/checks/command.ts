import { execAsync } from "../runner";
import type { ExerciseCheckResult, ExerciseContent } from "../types";

export async function commandCheck(
  lessonId: string,
  content: ExerciseContent,
  options?: { command?: string; cwd?: string }
): Promise<ExerciseCheckResult> {
  const command = options?.command || content.command;

  if (!command) {
    return {
      name: "Command Check",
      passed: false,
      error: "No command specified",
    };
  }

  try {
    const cwd = options?.cwd || process.cwd();
    const { stdout, stderr } = await execAsync(command, { cwd });

    return {
      name: "Command Execution",
      passed: true,
      message: `Command executed successfully: ${command}`,
      output: stdout || stderr,
    };
  } catch (error: any) {
    return {
      name: "Command Execution",
      passed: false,
      message: `Command failed: ${command}`,
      error: error.message || "Command execution failed",
      output: error.stdout || error.stderr || "",
    };
  }
}
