import chalk from "chalk";
import { isAuthenticated } from "../auth/storage";
import { api } from "../utils/api";
import { runExerciseChecks } from "../checks/runner";
import type { ExerciseContent } from "../checks/types";
import { getOrDownloadTestCase } from "../utils/testCaseManager";

interface RunOptions {
  submit?: boolean;
  bail?: boolean;
}

export async function runCommand(lessonId: string, options: RunOptions) {
  try {
    // Check authentication
    if (!isAuthenticated()) {
      console.error(chalk.red("✗ Not authenticated. Please login first:"));
      console.error(chalk.gray("  gitmastery login"));
      process.exit(1);
    }

    console.log(chalk.blue(`\n🔍 Running exercise validation for lesson: ${lessonId}\n`));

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
    console.log(chalk.blue("📥 Downloading test case...\n"));
    let testCase;
    try {
      testCase = await getOrDownloadTestCase(lessonId);
    } catch (error: any) {
      console.error(chalk.red(`✗ Failed to get test case: ${error.message}`));
      process.exit(1);
    }

    // Display lesson info
    console.log(chalk.bold(`📚 Lesson: ${lesson.title}`));
    if (testCase.instructions) {
      console.log(chalk.gray(`\n${testCase.instructions}\n`));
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

    // Run local checks (Boot.dev-like streaming output)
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

    let allPassed = checkResults.every((r) => r.passed);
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
      if (!options.submit) {
        console.log(chalk.gray("\nTip: Run with --submit to submit results anyway."));
      }

      process.exitCode = 1;
      return;
    } else {
      console.log(chalk.green("✓ All local checks passed!\n"));
    }

    // Submit to server if requested
    if (options.submit) {
      try {
        console.log(chalk.blue("Marking lesson complete...\n"));

        const report = JSON.stringify(
          checkResults.map((r) => ({
            name: r.name,
            passed: r.passed,
            error: r.error,
            details: r.details,
          }))
        );

        const completion = await api.completeLesson(lessonId, report);
        console.log(chalk.green("✓ Exercise completed locally and recorded on server!"));
        if (completion.completedLessons) {
          console.log(chalk.gray(`Completed lessons: ${completion.completedLessons.length}`));
        }

        process.exitCode = 0;
      } catch (error: any) {
        console.error(chalk.red(`✗ Failed to record completion: ${error.message}`));
        process.exitCode = 1;
        return;
      }
    } else {
      console.log(chalk.gray("\nTip: Add --submit flag to submit results to server:"));
      console.log(chalk.gray(`  gitmastery run ${lessonId} --submit\n`));
    }

    process.exitCode = 0;
  } catch (error: any) {
    console.error(chalk.red(`✗ Error: ${error.message || "Unknown error"}`));
    if (error.code === "ECONNREFUSED") {
      console.error(chalk.gray("Cannot connect to server. Please check your connection."));
    }
    process.exit(1);
  }
}
