# Git Mastery Hub CLI

Command-line tool for completing exercise lessons in Git Mastery Hub.

## Installation

### Global Install (recommended)

The easiest way to install is via npm (requires **Node.js 18+**):

```bash
npm install -g https://YOUR-DOMAIN.com/downloads/gitmastery-1.0.0.tgz
gitmastery --version
```

### From Source (contributors only)

```bash
# Clone the repository
git clone <repository-url>
cd git-mastery-hub

# Install dependencies
npm install

# Build the CLI
npm run cli:build

# Link globally (optional)
cd cli
npm link
```

### Global Installation

After building, you can install globally:

```bash
cd cli
npm install -g .
```

## Usage

### Login

Authenticate with your Git Mastery Hub account:

```bash
gitmastery login
```

This opens a browser page to complete login and connect your terminal. If auto-redirect isn't available, you'll copy/paste a one-time code into the terminal.

The authentication token is stored securely in your home directory.

### Check Status

Check if you're logged in:

```bash
gitmastery status
```

### Run Exercise

Run local validation for an exercise lesson:

```bash
gitmastery run <lesson-id>
```

Submit results to server for verification:

```bash
gitmastery run <lesson-id> --submit
# or
gitmastery run <lesson-id> -s
```

### Logout

Logout from your account:

```bash
gitmastery logout
```

## Configuration

### API URL

By default, the CLI connects to `http://localhost:3000/api`. To use a different server:

```bash
export GITMASTERY_API_URL=https://your-server.com/api
gitmastery run <lesson-id>
```

## Exercise Checks

The CLI runs various checks to validate exercises:

### Command Check

Validates that a command executes successfully.

### Output Check

Validates that command output matches expected output or pattern.

### File Check

Validates file existence, size, and content.

### Git Check

Validates Git repository state, branches, commits, and remotes.

## Security

- Authentication tokens are stored securely using the `conf` package
- Tokens are stored in `~/.gitmastery/auth.json` (or equivalent on Windows)
- Tokens are never logged or exposed in error messages

## Examples

```bash
# Login
gitmastery login

# Run local validation
gitmastery run abc123-def456-ghi789

# Submit for verification
gitmastery run abc123-def456-ghi789 --submit

# Check status
gitmastery status

# Logout
gitmastery logout
```

## Troubleshooting

### "Not authenticated" Error

Run `gitmastery login` to authenticate.

### "Cannot connect to server" Error

- Check your internet connection
- Verify the API URL is correct
- Ensure the backend server is running

### "Lesson not found" Error

- Verify the lesson ID is correct
- Ensure the lesson is an exercise-type lesson
- Check that you have access to the lesson

## Development

```bash
# Build
npm run cli:build

# Watch mode
npm run cli:dev

# Run directly
node cli/dist/index.js run <lesson-id>
```
