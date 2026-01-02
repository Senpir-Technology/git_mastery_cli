import inquirer from "inquirer";
import chalk from "chalk";
import { api } from "../utils/api";
import { setAuthData, isAuthenticated, getFrontendUrl } from "../auth/storage";
import { openBrowser } from "../utils/openBrowser";
import { startOtpCallbackServer } from "../auth/otpCallbackServer";
import { randomBytes } from "crypto";

function getJwtExpiresAtMillis(token: string): number | undefined {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return undefined;

    const payloadJson = Buffer.from(parts[1], "base64url").toString("utf-8");
    const payload = JSON.parse(payloadJson) as { exp?: number };
    if (!payload.exp || typeof payload.exp !== "number") return undefined;

    return payload.exp * 1000;
  } catch {
    return undefined;
  }
}

async function promptForOtp(frontendUrl: string): Promise<string> {
  const cliLoginUrl = `${frontendUrl.replace(/\/$/, "")}/cli/login`;
  console.log(chalk.gray(`Open this page to get a code: ${cliLoginUrl}`));
  openBrowser(cliLoginUrl);

  const { otp } = await inquirer.prompt([
    {
      type: "input",
      name: "otp",
      message: "Paste the login code shown in the browser:",
      validate: (input) => {
        if (!input || typeof input !== "string" || input.trim().length < 10) {
          return "Please paste the full login code";
        }
        return true;
      },
      filter: (input) => (typeof input === "string" ? input.trim() : input),
    },
  ]);

  return otp as string;
}

export async function loginCommand() {
  try {
    // Check if already logged in
    if (isAuthenticated()) {
      const { overwrite } = await inquirer.prompt([
        {
          type: "confirm",
          name: "overwrite",
          message: "You are already logged in. Do you want to login again?",
          default: false,
        },
      ]);

      if (!overwrite) {
        console.log(chalk.green('Already logged in. Use "gitmastery logout" to logout first.'));
        return;
      }
    }

    const frontendUrl = await getFrontendUrl();
    let otp: string | null = null;

    try {
      const state = randomBytes(16).toString("hex");
      const callbackServer = await startOtpCallbackServer({
        timeoutMs: 60 * 1000,
        expectedState: state,
      });

      const callbackUrlWithState = new URL(callbackServer.callbackUrl);
      callbackUrlWithState.searchParams.set("state", state);

      const cliLoginUrl = `${frontendUrl.replace(/\/$/, "")}/cli/login?callback=${encodeURIComponent(
        callbackUrlWithState.toString()
      )}`;

      console.log(chalk.blue("Opening your browser to complete login..."));
      console.log(chalk.gray("Waiting for the browser to redirect back automatically."));
      console.log(chalk.gray(`If it doesn't open, visit: ${cliLoginUrl}`));
      openBrowser(cliLoginUrl);

      const result = await callbackServer.waitForOtp();
      otp = result.otp;
    } catch (err: any) {
      const message = String(err?.message || "");
      const isTimeout = message.toLowerCase().includes("timed out");

      if (!isTimeout) {
        console.log(chalk.yellow("Auto-login failed; falling back to manual code entry."));
      } else {
        console.log(
          chalk.yellow("Could not auto-detect login; falling back to manual code entry.")
        );
      }

      otp = await promptForOtp(frontendUrl);
    }

    console.log(chalk.blue("Exchanging code for access token..."));
    const response = await api.otpLogin(otp);

    // Store auth data
    const expiresAt = getJwtExpiresAtMillis(response.token) || Date.now() + 7 * 24 * 60 * 60 * 1000;
    setAuthData({
      token: response.token,
      userId: response.user.id,
      email: response.user.email,
      expiresAt,
    });

    console.log(chalk.green(`✓ Successfully logged in as ${response.user.email}`));
    console.log(chalk.gray("You can now run exercises with: gitmastery run <lesson-id>"));
  } catch (error: any) {
    if (error.response?.status === 401) {
      console.error(chalk.red("✗ Invalid or expired login code"));
    } else if (error.response?.status === 400) {
      console.error(
        chalk.red(`✗ Login failed: ${error.response?.data?.message || "Invalid login code"}`)
      );
    } else if (error.code === "ECONNREFUSED") {
      console.error(
        chalk.red("✗ Cannot connect to server. Please check your connection and API URL.")
      );
      console.error(
        chalk.gray("Set GITMASTERY_API_URL environment variable if using a custom server.")
      );
    } else {
      console.error(chalk.red(`✗ Login failed: ${error.message || "Unknown error"}`));
    }
    process.exit(1);
  }
}
