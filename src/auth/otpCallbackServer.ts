import http from "http";

export interface OtpCallbackResult {
  otp: string;
}

export interface OtpCallbackServer {
  callbackUrl: string;
  waitForOtp: () => Promise<OtpCallbackResult>;
  close: () => Promise<void>;
}

function htmlPage(title: string, body: string): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title}</title>
  <style>
    body { font-family: system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif; padding: 24px; }
    code { background: #f3f4f6; padding: 2px 6px; border-radius: 4px; }
  </style>
</head>
<body>
  <h1>${title}</h1>
  <p>${body}</p>
  <script>
    try { window.close(); } catch {}
  </script>
</body>
</html>`;
}

export async function startOtpCallbackServer(options?: {
  timeoutMs?: number;
  expectedState?: string;
}): Promise<OtpCallbackServer> {
  const timeoutMs = options?.timeoutMs ?? 2 * 60 * 1000;
  const expectedState = options?.expectedState;

  let resolveOtp: ((result: OtpCallbackResult) => void) | null = null;
  let rejectOtp: ((err: Error) => void) | null = null;

  const otpPromise = new Promise<OtpCallbackResult>((resolve, reject) => {
    resolveOtp = resolve;
    rejectOtp = reject;
  });

  const server = http.createServer((req, res) => {
    try {
      const url = new URL(req.url || "/", "http://127.0.0.1");

      if (url.pathname !== "/callback") {
        res.statusCode = 404;
        res.setHeader("Content-Type", "text/plain");
        res.end("Not found");
        return;
      }

      const otp = url.searchParams.get("otp");
      if (!otp) {
        res.statusCode = 400;
        res.setHeader("Content-Type", "text/html");
        res.end(htmlPage("Missing code", "No login code was provided. You can close this tab."));
        return;
      }

      if (expectedState) {
        const state = url.searchParams.get("state");
        if (!state || state !== expectedState) {
          res.statusCode = 400;
          res.setHeader("Content-Type", "text/html");
          res.end(
            htmlPage(
              "Invalid login attempt",
              "Invalid login state. Please return to your terminal and try again."
            )
          );
          return;
        }
      }

      res.statusCode = 200;
      res.setHeader("Content-Type", "text/html");
      res.end(htmlPage("Connected", "You can return to your terminal."));

      resolveOtp?.({ otp });
    } catch {
      res.statusCode = 500;
      res.setHeader("Content-Type", "text/plain");
      res.end("Error");
    }
  });

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });

  const address = server.address();
  if (!address || typeof address === "string") {
    server.close();
    throw new Error("Failed to start local callback server");
  }

  const callbackUrl = `http://127.0.0.1:${address.port}/callback`;

  const timer = setTimeout(() => {
    rejectOtp?.(new Error("Timed out waiting for login"));
    server.close();
  }, timeoutMs);

  const close = async () => {
    clearTimeout(timer);
    await new Promise<void>((resolve) => server.close(() => resolve()));
  };

  const waitForOtp = async () => {
    try {
      return await otpPromise;
    } finally {
      await close();
    }
  };

  return { callbackUrl, waitForOtp, close };
}
