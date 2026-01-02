import { readFileSync, writeFileSync, mkdirSync, existsSync } from "fs";
import path from "path";
import os from "os";

interface AuthConfig {
  token: string;
  userId: string;
  email: string;
  expiresAt?: number;
  apiUrl?: string;
  frontendUrl?: string;
}

// Get config file path
const configDir = path.join(os.homedir(), ".gitmastery");
const configFile = path.join(configDir, "auth.json");

function ensureConfigDir(): void {
  if (!existsSync(configDir)) {
    mkdirSync(configDir, { recursive: true });
  }
}

function loadConfig(): AuthConfig {
  ensureConfigDir();
  if (!existsSync(configFile)) {
    return { token: "", userId: "", email: "" };
  }
  try {
    const data = readFileSync(configFile, "utf-8");
    return JSON.parse(data);
  } catch {
    return { token: "", userId: "", email: "" };
  }
}

function saveConfig(config: AuthConfig): void {
  ensureConfigDir();
  writeFileSync(configFile, JSON.stringify(config, null, 2), "utf-8");
  // Set restrictive permissions (owner read/write only)
  if (process.platform !== "win32") {
    try {
      require("fs").chmodSync(configFile, 0o600);
    } catch {
      // Ignore chmod errors
    }
  }
}

function updateConfig(patch: Partial<AuthConfig>): void {
  const current = loadConfig();
  saveConfig({ ...current, ...patch });
}

export function getAuthToken(): string | null {
  const config = loadConfig();
  const token = config.token;
  const expiresAt = config.expiresAt;

  // Check if token is expired
  if (expiresAt && expiresAt < Date.now()) {
    return null;
  }

  return token || null;
}

export function getUserId(): string | null {
  const config = loadConfig();
  return config.userId || null;
}

export function getEmail(): string | null {
  const config = loadConfig();
  return config.email || null;
}

export function setAuthData(data: {
  token: string;
  userId: string;
  email: string;
  expiresAt?: number;
}): void {
  updateConfig({
    token: data.token,
    userId: data.userId,
    email: data.email,
    expiresAt: data.expiresAt,
  });
}

export function clearAuthData(): void {
  // Keep server URLs so logout doesn't force reconfiguration.
  updateConfig({ token: "", userId: "", email: "", expiresAt: undefined });
}

export function isAuthenticated(): boolean {
  const token = getAuthToken();
  return !!token;
}

export async function getApiUrl(): Promise<string> {
  const config = loadConfig();
  // Allow overriding API URL via environment variable
  return process.env.GITMASTERY_API_URL || (config as any).apiUrl || "http://localhost:3000/api";
}

export async function getFrontendUrl(): Promise<string> {
  const config = loadConfig();
  return (
    process.env.GITMASTERY_FRONTEND_URL || (config as any).frontendUrl || "http://localhost:5173"
  );
}

export function getStoredApiUrl(): string | null {
  const config = loadConfig();
  return config.apiUrl || null;
}

export function getStoredFrontendUrl(): string | null {
  const config = loadConfig();
  return config.frontendUrl || null;
}

export function setStoredApiUrl(apiUrl: string): void {
  updateConfig({ apiUrl });
}

export function setStoredFrontendUrl(frontendUrl: string): void {
  updateConfig({ frontendUrl });
}
