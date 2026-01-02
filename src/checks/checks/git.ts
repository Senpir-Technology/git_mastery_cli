import { existsSync } from "fs";
import path from "path";
import { execAsync } from "../runner";
import type { ExerciseCheckResult, ExerciseContent } from "../types";

export async function gitCheck(
  lessonId: string,
  content: ExerciseContent,
  options?: {
    isRepository?: boolean;
    branch?: string;
    hasCommit?: boolean;
    remote?: string;
  }
): Promise<ExerciseCheckResult> {
  const cwd = process.cwd();
  const gitDir = path.join(cwd, ".git");
  const isGitRepo = existsSync(gitDir);

  // If not in a Git repository and no Git checks are required, skip
  if (!isGitRepo && !options) {
    return {
      name: "Git Repository Check",
      passed: true,
      message: "Not in a Git repository (optional check)",
    };
  }

  // Check if should be a repository
  if (options?.isRepository === true && !isGitRepo) {
    return {
      name: "Git Repository Check",
      passed: false,
      message: "Not in a Git repository",
      error: "Expected to be in a Git repository",
    };
  }

  if (!isGitRepo) {
    return {
      name: "Git Repository Check",
      passed: true,
      message: "Not in a Git repository (not required)",
    };
  }

  // Check current branch
  if (options?.branch) {
    try {
      const { stdout } = await execAsync("git branch --show-current", { cwd });
      const currentBranch = stdout.trim();
      if (currentBranch !== options.branch) {
        return {
          name: "Git Branch Check",
          passed: false,
          message: `Wrong branch: expected "${options.branch}", got "${currentBranch}"`,
          error: `Expected branch: ${options.branch}`,
        };
      }
    } catch (error: any) {
      return {
        name: "Git Branch Check",
        passed: false,
        message: "Failed to check Git branch",
        error: error.message,
      };
    }
  }

  // Check if has commits
  if (options?.hasCommit === true) {
    try {
      await execAsync("git rev-parse HEAD", { cwd });
    } catch (error) {
      return {
        name: "Git Commit Check",
        passed: false,
        message: "Repository has no commits",
        error: "Expected at least one commit",
      };
    }
  }

  // Check remote
  if (options?.remote) {
    try {
      const { stdout } = await execAsync("git remote -v", { cwd });
      if (!stdout.includes(options.remote)) {
        return {
          name: "Git Remote Check",
          passed: false,
          message: `Remote not found: ${options.remote}`,
          error: `Expected remote: ${options.remote}`,
        };
      }
    } catch (error: any) {
      return {
        name: "Git Remote Check",
        passed: false,
        message: "Failed to check Git remotes",
        error: error.message,
      };
    }
  }

  return {
    name: "Git Repository Check",
    passed: true,
    message: "Git repository checks passed",
  };
}
