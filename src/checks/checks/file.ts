import { existsSync, readFileSync, statSync } from "fs";
import path from "path";
import type { ExerciseCheckResult, ExerciseContent } from "../types";

export async function fileCheck(
  lessonId: string,
  content: ExerciseContent,
  options?: {
    path?: string;
    exists?: boolean;
    contains?: string;
    size?: { min?: number; max?: number };
  }
): Promise<ExerciseCheckResult> {
  const filePath = options?.path;
  const shouldExist = options?.exists !== false; // Default to true
  const contains = options?.contains;
  const size = options?.size;

  if (!filePath) {
    return {
      name: "File Check",
      passed: false,
      error: "No file path specified",
    };
  }

  const fullPath = path.resolve(process.cwd(), filePath);
  const exists = existsSync(fullPath);

  // Check existence
  if (shouldExist && !exists) {
    return {
      name: "File Existence",
      passed: false,
      message: `File not found: ${filePath}`,
      error: `Expected file at: ${fullPath}`,
    };
  }

  if (!shouldExist && exists) {
    return {
      name: "File Existence",
      passed: false,
      message: `File should not exist: ${filePath}`,
      error: `Unexpected file found at: ${fullPath}`,
    };
  }

  if (!exists) {
    return {
      name: "File Check",
      passed: true,
      message: `File correctly does not exist: ${filePath}`,
    };
  }

  // Check file size if specified
  if (size) {
    const stats = statSync(fullPath);
    const fileSize = stats.size;

    if (size.min !== undefined && fileSize < size.min) {
      return {
        name: "File Size Check",
        passed: false,
        message: `File is too small: ${filePath}`,
        error: `Expected minimum size: ${size.min} bytes, got: ${fileSize} bytes`,
      };
    }

    if (size.max !== undefined && fileSize > size.max) {
      return {
        name: "File Size Check",
        passed: false,
        message: `File is too large: ${filePath}`,
        error: `Expected maximum size: ${size.max} bytes, got: ${fileSize} bytes`,
      };
    }
  }

  // Check file contents if specified
  if (contains) {
    try {
      const fileContent = readFileSync(fullPath, "utf-8");
      if (!fileContent.includes(contains)) {
        return {
          name: "File Content Check",
          passed: false,
          message: `File does not contain expected content: ${filePath}`,
          error: `Expected to find: "${contains}"`,
        };
      }
    } catch (error: any) {
      return {
        name: "File Content Check",
        passed: false,
        message: `Failed to read file: ${filePath}`,
        error: error.message,
      };
    }
  }

  return {
    name: "File Check",
    passed: true,
    message: `File check passed: ${filePath}`,
  };
}
