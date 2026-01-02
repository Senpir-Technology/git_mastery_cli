import inquirer from "inquirer";
import chalk from "chalk";
import {
  getApiUrl,
  getFrontendUrl,
  getStoredApiUrl,
  getStoredFrontendUrl,
  setStoredApiUrl,
  setStoredFrontendUrl,
} from "../auth/storage";

function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export async function configureCommand() {
  try {
    const effectiveApiUrl = await getApiUrl();
    const effectiveFrontendUrl = await getFrontendUrl();

    const storedApiUrl = getStoredApiUrl();
    const storedFrontendUrl = getStoredFrontendUrl();

    console.log(chalk.blue("GitMastery CLI configuration"));
    console.log(
      chalk.gray(
        `API URL: ${effectiveApiUrl}${process.env.GITMASTERY_API_URL ? " (env override)" : ""}`
      )
    );
    console.log(
      chalk.gray(
        `Frontend URL: ${effectiveFrontendUrl}${process.env.GITMASTERY_FRONTEND_URL ? " (env override)" : ""}`
      )
    );

    const { apiUrl, frontendUrl } = await inquirer.prompt([
      {
        type: "input",
        name: "apiUrl",
        message: "API URL (blank to keep current):",
        default: storedApiUrl || effectiveApiUrl,
        validate: (input) => {
          if (!input || String(input).trim().length === 0) return true;
          return isValidHttpUrl(String(input).trim()) ? true : "Enter a valid http(s) URL";
        },
        filter: (input) => String(input || "").trim(),
      },
      {
        type: "input",
        name: "frontendUrl",
        message: "Frontend URL (blank to keep current):",
        default: storedFrontendUrl || effectiveFrontendUrl,
        validate: (input) => {
          if (!input || String(input).trim().length === 0) return true;
          return isValidHttpUrl(String(input).trim()) ? true : "Enter a valid http(s) URL";
        },
        filter: (input) => String(input || "").trim(),
      },
    ]);

    if (apiUrl && apiUrl.length > 0) {
      setStoredApiUrl(apiUrl);
    }

    if (frontendUrl && frontendUrl.length > 0) {
      setStoredFrontendUrl(frontendUrl);
    }

    console.log(chalk.green("✓ Saved configuration"));
  } catch (error: any) {
    console.error(chalk.red(`✗ Configure failed: ${error.message || "Unknown error"}`));
    process.exit(1);
  }
}
