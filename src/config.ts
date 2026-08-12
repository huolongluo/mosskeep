import { config as loadEnv } from "dotenv";
import { resolve } from "node:path";

loadEnv({ path: resolve(process.cwd(), ".env") });

function required(name: string): string {
  const v = process.env[name]?.trim();
  if (!v) throw new Error(`Missing env ${name}`);
  return v;
}

function bool(name: string, fallback = false): boolean {
  const v = process.env[name]?.trim().toLowerCase();
  if (v === undefined || v === "") return fallback;
  return v === "1" || v === "true" || v === "yes";
}

export const config = {
  apiKey: required("KEEPERHUB_API_KEY"),
  baseUrl: (process.env.KEEPERHUB_BASE_URL ?? "https://app.keeperhub.com").replace(/\/$/, ""),
  defaultChainId: Number(process.env.DEFAULT_CHAIN_ID ?? "84532"),
  dryRun: bool("DRY_RUN", false),
  maxNativeTransfer: Number(process.env.MAX_NATIVE_TRANSFER ?? "0.01"),
  allowlistRecipients: (process.env.ALLOWLIST_RECIPIENTS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean),
};

export type AppConfig = typeof config;
