import { spawn } from "child_process";

export function openBrowser(url: string): void {
  try {
    const platform = process.platform;

    if (platform === "darwin") {
      spawn("open", [url], { stdio: "ignore", detached: true }).unref();
      return;
    }

    if (platform === "win32") {
      spawn("cmd", ["/c", "start", "", url], { stdio: "ignore", detached: true }).unref();
      return;
    }

    // linux and everything else
    spawn("xdg-open", [url], { stdio: "ignore", detached: true }).unref();
  } catch {
    // best-effort
  }
}
