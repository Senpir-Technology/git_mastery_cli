# Git Mastery Hub CLI - Installation Guide

## Overview

The Git Mastery Hub CLI is a command-line tool that allows you to complete exercise lessons locally on your machine. It automatically downloads test cases, runs validation checks, and submits your results to the server.

## Prerequisites

- Node.js (version 18 or higher)
- npm (version 9 or higher)
- Git installed on your system (needed for the exercises)
- Access to the Git Mastery Hub platform

## Installation

### Recommended (easy): Install via npm

This is the simplest option (no cloning, no building):

```bash
npm install -g https://YOUR-DOMAIN.com/downloads/gitmastery-1.0.0.tgz
gitmastery --version
```

### Contributors: Install from source

If you're developing the CLI itself, install from this repository:

```bash
npm install
npm run cli:build
cd cli
npm install -g .
```

### Verify installation

Open a new terminal and verify the installation:

```bash
gitmastery --version
```

You should see the version number (e.g., `1.0.0`).

## Authentication

Before using the CLI, you need to log in to your Git Mastery Hub account:

```bash
gitmastery login
```

This opens a browser page to complete login and connect your terminal. In most cases it will redirect back automatically; otherwise you'll copy/paste a one-time code into the terminal.

Your authentication token will be securely stored locally.

## Usage

### Testing Your Solution Locally

To test your solution without submitting:

```bash
gitmastery run <lesson-id>
```

Replace `<lesson-id>` with the ID of the exercise lesson you're working on. You can find this ID in the lesson URL on the Git Mastery Hub website.

The CLI will:

1. Download the test case for the lesson (if not already cached)
2. Run validation checks locally
3. Display the results

### Submitting Your Solution

When you're ready to submit your solution:

```bash
gitmastery submit <lesson-id>
```

Or use the `--submit` flag with the `run` command:

```bash
gitmastery run <lesson-id> --submit
```

The CLI will:

1. Download/load the test case
2. Run validation checks locally
3. If all checks pass, submit results to the server
4. If submission is successful, automatically delete the test case
5. If submission fails, keep the test case for you to retry

### Other Commands

- **Check authentication status:**

  ```bash
  gitmastery status
  ```

- **Logout:**
  ```bash
  gitmastery logout
  ```

## How It Works

1. **Test Case Download**: When you run a command, the CLI automatically downloads the test case for that lesson from the server and stores it locally in `~/.gitmastery/test-cases/`.

2. **Local Validation**: The CLI runs all validation checks on your local machine, reducing server load.

3. **Automatic Cleanup**: If your submission is successful, the test case is automatically deleted. If it fails, the test case is kept so you can fix issues and try again.

4. **Secure Storage**: Your authentication token is stored securely in `~/.gitmastery/auth.json` with restricted file permissions.

## Configuration

### API URL

By default, the CLI connects to `http://localhost:3000/api`. To use a different server, set the `GITMASTERY_API_URL` environment variable:

```bash
export GITMASTERY_API_URL=https://api.yourdomain.com/api
```

## Troubleshooting

### Command Not Found

If you see `gitmastery: command not found`:

1. Make sure you ran `npm link` from the `cli/` directory
2. Restart your terminal
3. Verify your `PATH` includes npm's global bin directory

### Authentication Errors

If you get authentication errors:

1. Run `gitmastery login` again
2. Check that your token hasn't expired
3. Verify you're using the correct email and password

### Test Case Download Fails

If test case download fails:

1. Check your internet connection
2. Verify the lesson ID is correct
3. Ensure you're logged in (`gitmastery status`)
4. Check that the backend server is running and accessible

### Local Checks Fail

If local validation checks fail:

1. Review the error messages carefully
2. Make sure you're in the correct directory
3. Verify your Git repository state matches the exercise requirements
4. Check that all required files exist and have the correct content

## Uninstallation

To uninstall the CLI:

```bash
npm unlink -g gitmastery
```

Then remove the configuration directory:

```bash
rm -rf ~/.gitmastery
```

## Support

For issues or questions:

1. Check the main project README
2. Review the troubleshooting section above
3. Open an issue on the project repository
