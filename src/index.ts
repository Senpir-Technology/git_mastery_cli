#!/usr/bin/env node

import { Command } from "commander";
import { loginCommand } from "./commands/login";
import { runCommand } from "./commands/run";
import { submitCommand } from "./commands/submit";
import { logoutCommand } from "./commands/logout";
import { statusCommand } from "./commands/status";
import { configureCommand } from "./commands/configure";

// Version is set at build time or defaults to 1.0.0
const version = process.env.npm_package_version || "1.0.0";

const program = new Command();

program
  .name("gitmastery")
  .description("Git Mastery Hub CLI - Command-line tool for exercise lessons")
  .version(version);

// Login command
program.command("login").description("Login to your Git Mastery Hub account").action(loginCommand);

// Logout command
program
  .command("logout")
  .description("Logout from your Git Mastery Hub account")
  .action(logoutCommand);

// Status command
program.command("status").description("Check authentication status").action(statusCommand);

// Configure command
program
  .command("configure")
  .description("Configure API and frontend URLs")
  .action(configureCommand);

// Run command
program
  .command("run <lesson-id>")
  .description("Run exercise validation locally (test without submitting)")
  .option("-s, --submit", "Submit results to server after validation")
  .option("--no-bail", "Do not stop on first failed check")
  .action(runCommand);

// Submit command
program
  .command("submit <lesson-id>")
  .description("Run validation and submit results to server")
  .option("--no-bail", "Do not stop on first failed check")
  .action(submitCommand);

// Parse arguments
program.parse();
