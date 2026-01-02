import chalk from "chalk";
import { clearAuthData, isAuthenticated } from "../auth/storage";

export function logoutCommand() {
  if (!isAuthenticated()) {
    console.log(chalk.yellow("You are not logged in."));
    return;
  }

  clearAuthData();
  console.log(chalk.green("✓ Successfully logged out"));
}
