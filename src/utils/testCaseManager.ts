import fs from "fs-extra";
import path from "path";
import os from "os";
import axios from "axios";
import { getAuthToken, getApiUrl } from "../auth/storage";
import chalk from "chalk";

const TEST_CASES_DIR = path.join(os.homedir(), ".gitmastery", "test-cases");

export interface TestCase {
  checks?: Array<{
    type: string;
    name?: string;
    [key: string]: any;
  }>;

  // Boot.dev-like ordered checks
  // Each step is a single check config plus a human-friendly display name.
  steps?: Array<{
    name: string;
    type: string;
    [key: string]: any;
  }>;
  instructions?: string;
  command?: string;
  expectedOutput?: string;
  expectedPattern?: string;
}

/**
 * Ensure test cases directory exists
 */
async function ensureTestCasesDir(): Promise<string> {
  await fs.ensureDir(TEST_CASES_DIR);
  return TEST_CASES_DIR;
}

/**
 * Get path to test case file for a lesson
 */
function getTestCasePath(lessonId: string): string {
  return path.join(TEST_CASES_DIR, `${lessonId}.json`);
}

/**
 * Download test case from server
 */
export async function downloadTestCase(lessonId: string): Promise<TestCase> {
  const apiUrl = await getApiUrl();
  const token = getAuthToken();

  if (!token) {
    throw new Error("Not authenticated. Please run: gitmastery login");
  }

  try {
    const response = await axios.get(`${apiUrl}/lessons/${lessonId}/test-case`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const testCase: TestCase = response.data;

    // Save test case locally
    await ensureTestCasesDir();
    const testCasePath = getTestCasePath(lessonId);
    await fs.writeJSON(testCasePath, testCase, { spaces: 2 });

    console.log(chalk.green(`✓ Test case downloaded for lesson: ${lessonId}`));
    return testCase;
  } catch (error: any) {
    if (error.response?.status === 404) {
      throw new Error(`Test case not found for lesson: ${lessonId}`);
    }
    if (error.response?.status === 401) {
      throw new Error("Authentication failed. Please login again: gitmastery login");
    }
    throw new Error(`Failed to download test case: ${error.message}`);
  }
}

/**
 * Load test case from local storage
 */
export async function loadTestCase(lessonId: string): Promise<TestCase | null> {
  const testCasePath = getTestCasePath(lessonId);

  if (!(await fs.pathExists(testCasePath))) {
    return null;
  }

  try {
    return await fs.readJSON(testCasePath);
  } catch (error: any) {
    console.warn(chalk.yellow(`Warning: Failed to load test case: ${error.message}`));
    return null;
  }
}

/**
 * Delete test case from local storage
 */
export async function deleteTestCase(lessonId: string): Promise<void> {
  const testCasePath = getTestCasePath(lessonId);

  if (await fs.pathExists(testCasePath)) {
    await fs.remove(testCasePath);
    console.log(chalk.green(`✓ Test case cleaned up for lesson: ${lessonId}`));
  }
}

/**
 * Get or download test case (downloads if not exists locally)
 */
export async function getOrDownloadTestCase(lessonId: string): Promise<TestCase> {
  // Try to load from local storage first
  const localTestCase = await loadTestCase(lessonId);
  if (localTestCase) {
    return localTestCase;
  }

  // Download from server if not found locally
  return downloadTestCase(lessonId);
}
