import { createHash, randomUUID } from "node:crypto";
import type { AppConfig } from "./config.js";

export type ChainInfo = {
  id?: string;
  name?: string;
  label?: string;
  chainId?: number | string;
  numericChainId?: number;
  isEnabled?: boolean;
  isTestnet?: boolean;
  [k: string]: unknown;
};

export type Integration = {
  id: string;
  name?: string;
  type?: string;
  address?: string;
  [k: string]: unknown;
};

export type TransferRequest = {
  chainId: number;
  recipientAddress: string;
  amount: string;
  tokenAddress?: string;
  simulate?: boolean;
};

export type SimulateResult = {
  success: boolean;
  status?: string;
  wouldRevert?: boolean;
  estimatedGas?: string | number;
  error?: string;
  [k: string]: unknown;
};

export type ExecutionAccepted = {
  executionId: string;
  status?: string;
  transactionHash?: string;
  transactionLink?: string;
  idempotentReplay?: boolean;
  [k: string]: unknown;
};

export type ExecutionStatus = {
  executionId?: string;
  status: string;
  transactionHash?: string;
  transactionLink?: string;
  sponsored?: boolean;
  receipts?: unknown[];
  error?: string;
  [k: string]: unknown;
};

function joinUrl(base: string, path: string): string {
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

export class KeeperHubClient {
  constructor(private readonly cfg: AppConfig) {}

  private async request<T>(
    path: string,
    init: RequestInit & { idempotencyKey?: string } = {},
  ): Promise<{ data: T; headers: Headers; status: number }> {
    const headers = new Headers(init.headers);
    headers.set("Authorization", `Bearer ${this.cfg.apiKey}`);
    headers.set("Accept", "application/json");
    if (init.body && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    if (init.idempotencyKey) {
      headers.set("Idempotency-Key", init.idempotencyKey);
    }

    const res = await fetch(joinUrl(this.cfg.baseUrl, path), {
      ...init,
      headers,
    });

    const text = await res.text();
    let data: unknown = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = { raw: text };
      }
    }

    if (!res.ok) {
      const err = new Error(
        `KeeperHub ${init.method ?? "GET"} ${path} → ${res.status}: ${text.slice(0, 800)}`,
      );
      (err as Error & { status?: number; body?: unknown }).status = res.status;
      (err as Error & { status?: number; body?: unknown }).body = data;
      throw err;
    }

    return { data: data as T, headers: res.headers, status: res.status };
  }

  async listChains(): Promise<ChainInfo[]> {
    const { data } = await this.request<ChainInfo[] | { items?: ChainInfo[] }>("/api/chains");
    return Array.isArray(data) ? data : (data.items ?? []);
  }

  async listIntegrations(): Promise<Integration[]> {
    const { data } = await this.request<Integration[] | { items?: Integration[] }>(
      "/api/integrations",
    );
    return Array.isArray(data) ? data : (data.items ?? []);
  }

  async getWalletAddress(): Promise<string> {
    const integrations = await this.listIntegrations();
    const wallet = integrations.find((i) => i.type === "web3" && i.address);
    if (!wallet?.address) throw new Error("No web3 wallet integration found on KeeperHub org");
    return wallet.address;
  }

  async simulateTransfer(body: Omit<TransferRequest, "simulate">): Promise<SimulateResult> {
    const { data } = await this.request<SimulateResult>("/api/execute/transfer", {
      method: "POST",
      body: JSON.stringify({ ...body, simulate: true }),
    });
    return data;
  }

  async executeTransfer(
    body: Omit<TransferRequest, "simulate">,
    idempotencyKey: string,
  ): Promise<ExecutionAccepted> {
    const { data } = await this.request<ExecutionAccepted>("/api/execute/transfer", {
      method: "POST",
      body: JSON.stringify(body),
      idempotencyKey,
    });
    return data;
  }

  async getExecutionStatus(executionId: string): Promise<{
    status: ExecutionStatus;
    pollHintSeconds: number;
  }> {
    const { data, headers } = await this.request<ExecutionStatus>(
      `/api/execute/${executionId}/status`,
    );
    const hint = Number(headers.get("X-Poll-Interval-Hint") ?? "2");
    return { status: data, pollHintSeconds: Number.isFinite(hint) ? hint : 2 };
  }

  async waitForExecution(
    executionId: string,
    opts: { timeoutMs?: number } = {},
  ): Promise<ExecutionStatus> {
    const timeoutMs = opts.timeoutMs ?? 120_000;
    const started = Date.now();
    while (Date.now() - started < timeoutMs) {
      const { status, pollHintSeconds } = await this.getExecutionStatus(executionId);
      const s = (status.status ?? "").toLowerCase();
      if (["completed", "failed", "error", "cancelled", "system_error"].includes(s)) {
        return status;
      }
      if (pollHintSeconds === 0) return status;
      await new Promise((r) => setTimeout(r, Math.max(1, pollHintSeconds) * 1000));
    }
    throw new Error(`Timed out waiting for execution ${executionId}`);
  }
}

/** Stable idempotency key from intent fields (KeeperHub recommended shape). */
export function stableTransferKey(input: {
  taskId: string;
  chainId: number;
  recipientAddress: string;
  amount: string;
  tokenAddress?: string;
}): string {
  const taskId = encodePart(input.taskId.trim());
  const chainId = String(Number(input.chainId));
  const recipient = input.recipientAddress.toLowerCase();
  const amount = canonicalizeAmount(input.amount);
  const token = (input.tokenAddress ?? "").toLowerCase();
  const joined = `${taskId}|${chainId}|${recipient}|${amount}|${token}`;
  return createHash("sha256").update(joined, "utf8").digest("hex");
}

export function freshTaskId(prefix = "mosskeep"): string {
  return `${prefix}-${randomUUID()}`;
}

function encodePart(s: string): string {
  return s.replace(/%/g, "%25").replace(/\|/g, "%7C");
}

function canonicalizeAmount(raw: string): string {
  let s = raw.trim();
  if (!s || s.startsWith("+") || s.startsWith("-")) {
    throw new Error(`Invalid amount: ${raw}`);
  }
  if (/[eE]/.test(s)) throw new Error(`Exponent amounts not allowed: ${raw}`);
  if (s.startsWith(".")) s = `0${s}`;
  if (s.includes(".")) {
    let [a, b] = s.split(".");
    a = a.replace(/^0+(?=\d)/, "") || "0";
    b = b.replace(/0+$/, "");
    s = b ? `${a}.${b}` : a;
  } else {
    s = s.replace(/^0+(?=\d)/, "") || "0";
  }
  return s || "0";
}
