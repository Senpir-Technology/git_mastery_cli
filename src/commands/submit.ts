import chalk from "chalk";
import { isAuthenticated } from "../auth/storage";
import { api } from "../utils/api";
import { runExerciseChecks } from "../checks/runner";
import type { ExerciseCheckResult, ExerciseContent } from "../checks/types";
import { getOrDownloadTestCase, deleteTestCase } from "../utils/testCaseManager";

interface SubmitOptions {
  bail?: boolean;
}

export async function submitCommand(lessonId: string, options: SubmitOptions) {
  try {
    // Check authentication
    if (!isAuthenticated()) {
      console.error(chalk.red("✗ Not authenticated. Please login first:"));
      console.error(chalk.gray("  gitmastery login"));
      process.exit(1);
    }

    console.log(chalk.blue(`\n🚀 Submitting exercise solution for lesson: ${lessonId}\n`));

    // Fetch lesson details
    let lesson;
    try {
      lesson = await api.getLesson(lessonId);
    } catch (error: any) {
      if (error.response?.status === 404) {
        console.error(chalk.red(`✗ Lesson not found: ${lessonId}`));
        process.exit(1);
      }
      throw error;
    }

    // Verify it's an exercise lesson
    if (lesson.type !== "exercise") {
      console.error(chalk.red(`✗ Lesson "${lesson.title}" is not an exercise lesson.`));
      console.error(chalk.gray("The CLI can only be used for exercise-type lessons."));
      process.exit(1);
    }

    // Download or load test case
    console.log(chalk.blue("📥 Loading test case...\n"));
    let testCase;
    try {
      testCase = await getOrDownloadTestCase(lessonId);
    } catch (error: any) {
      console.error(chalk.red(`✗ Failed to get test case: ${error.message}`));
      process.exit(1);
    }

    const checksFromSteps =
      testCase.steps && testCase.steps.length > 0
        ? testCase.steps.map(({ name, ...check }, index) => ({
            ...check,
            name: `Step ${index + 1}: ${name}`,
          }))
        : undefined;

    // Convert test case to ExerciseContent format
    const exerciseContent: ExerciseContent = {
      instructions: testCase.instructions,
      command: testCase.command,
      expectedOutput: testCase.expectedOutput,
      expectedPattern: testCase.expectedPattern,
      checks: checksFromSteps || testCase.checks,
    };

    const expectedTotalChecks =
      exerciseContent.checks && exerciseContent.checks.length > 0
        ? exerciseContent.checks.length
        : (exerciseContent.command ? 1 : 0) +
          (exerciseContent.expectedOutput || exerciseContent.expectedPattern ? 1 : 0) +
          1; // git check

    // Run local checks
    console.log(chalk.blue("🧪 Running local validation checks...\n"));
    const checkResults = await runExerciseChecks(
      lessonId,
      exerciseContent,
      (event) => {
        if (event.type === "start") {
          console.log(chalk.gray(`→ ${event.name}`));
          return;
        }

        const result = event.result;
        const icon = result.passed ? chalk.green("✓") : chalk.red("✗");
        console.log(`${icon} ${result.name}`);

        if (!result.passed) {
          if (result.message) {
            console.log(chalk.gray(`  ${result.message}`));
          }
          if (result.error) {
            console.log(chalk.red(`  Error: ${result.error}`));
          }
          if (result.output) {
            const maxLen = 4000;
            const out =
              result.output.length > maxLen
                ? result.output.slice(0, maxLen) + "\n…(truncated)"
                : result.output;
            console.log(chalk.gray("  Output:"));
            console.log(
              chalk.gray(
                out
                  .split("\n")
                  .map((l) => `    ${l}`)
                  .join("\n")
              )
            );
          }
        }
      },
      { stopOnFailure: options.bail !== false }
    );

    const allPassed = checkResults.every((r) => r.passed);
    const executedCount = checkResults.length;
    const passedCount = checkResults.filter((r) => r.passed).length;
    const stoppedEarly = executedCount < expectedTotalChecks;
    const summarySuffix = stoppedEarly ? " (stopped early)" : "";
    console.log(
      chalk.gray(`Summary: ${passedCount}/${executedCount} checks passed${summarySuffix}`)
    );
    console.log("");

    if (!allPassed) {
      console.log(chalk.red("✗ Local validation failed. Please fix the issues above."));
      console.log(chalk.yellow("💡 Test case kept locally. Fix the issues and try again."));
      process.exitCode = 1;
      return;
    }

    console.log(chalk.green("✓ All local checks passed!\n"));

    // Submit to server
    console.log(chalk.blue("📤 Recording completion on server...\n"));

    // Collect output from checks as JSON
    const output = JSON.stringify(
      checkResults.map((r) => ({
        name: r.name,
        passed: r.passed,
        error: r.error,
        details: r.details,
      }))
    );

    try {
      const completion = await api.completeLesson(lessonId, output);

      console.log(chalk.green("✓ Exercise completed locally and recorded on server!"));
      if (completion.completedLessons) {
        console.log(chalk.gray(`Completed lessons: ${completion.completedLessons.length}`));
      }

      // Clean up test case on success
      await deleteTestCase(lessonId);

      process.exitCode = 0;
    } catch (error: any) {
      console.error(chalk.red(`✗ Failed to record completion: ${error.message}`));
      console.log(chalk.yellow("💡 Test case kept locally. Fix the issues and try again."));
      process.exitCode = 1;
      return;
    }
  } catch (error: any) {
    console.error(chalk.red(`✗ Error: ${error.message || "Unknown error"}`));
    if (error.code === "ECONNREFUSED") {
      console.error(chalk.gray("Cannot connect to server. Please check your connection."));
    }
    process.exit(1);
  }
}
