import chalk from "chalk";
import {
  isAuthenticated,
  getEmail,
  getApiUrl,
  getFrontendUrl,
  getStoredApiUrl,
  getStoredFrontendUrl,
} from "../auth/storage";

function sourceLabel(envOverride: string | undefined, storedValue: string | null): string {
  if (envOverride) return " (env override)";
  if (storedValue) return " (saved)";
  return " (default)";
}

export async function statusCommand() {
  const authed = isAuthenticated();

  const effectiveApiUrl = await getApiUrl();
  const effectiveFrontendUrl = await getFrontendUrl();
  const storedApiUrl = getStoredApiUrl();
  const storedFrontendUrl = getStoredFrontendUrl();

  if (!authed) {
    console.log(chalk.yellow("Not logged in."));
    console.log(chalk.gray('Run "gitmastery login" to authenticate.'));
    console.log("");
    console.log(chalk.blue("Configuration"));
    console.log(
      chalk.gray(
        `API URL: ${effectiveApiUrl}${sourceLabel(process.env.GITMASTERY_API_URL, storedApiUrl)}`
      )
    );
    console.log(
      chalk.gray(
        `Frontend URL: ${effectiveFrontendUrl}${sourceLabel(
          process.env.GITMASTERY_FRONTEND_URL,
          storedFrontendUrl
        )}`
      )
    );
    return;
  }

  const email = getEmail();
  console.log(chalk.green("✓ Authenticated"));
  if (email) console.log(chalk.gray(`Email: ${email}`));
  console.log("");
  console.log(chalk.blue("Configuration"));
  console.log(
    chalk.gray(
      `API URL: ${effectiveApiUrl}${sourceLabel(process.env.GITMASTERY_API_URL, storedApiUrl)}`
    )
  );
  console.log(
    chalk.gray(
      `Frontend URL: ${effectiveFrontendUrl}${sourceLabel(
        process.env.GITMASTERY_FRONTEND_URL,
        storedFrontendUrl
      )}`
    )
  );
}
