import type { AppConfig } from "./config.js";

export type PlannedTransfer = {
  kind: "transfer";
  chainId: number;
  recipientAddress: string;
  amount: string;
  reason: string;
};

export type PolicyDecision =
  | { ok: true }
  | { ok: false; code: string; message: string };

export function evaluateTransferPolicy(
  cfg: AppConfig,
  plan: PlannedTransfer,
): PolicyDecision {
  const amount = Number(plan.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, code: "invalid_amount", message: `Amount must be > 0, got ${plan.amount}` };
  }
  if (amount > cfg.maxNativeTransfer) {
    return {
      ok: false,
      code: "max_transfer_exceeded",
      message: `Amount ${plan.amount} exceeds MAX_NATIVE_TRANSFER=${cfg.maxNativeTransfer}`,
    };
  }
  if (!/^0x[a-fA-F0-9]{40}$/.test(plan.recipientAddress)) {
    return { ok: false, code: "bad_recipient", message: "Recipient is not a 20-byte hex address" };
  }
  if (cfg.allowlistRecipients.length > 0) {
    const ok = cfg.allowlistRecipients.includes(plan.recipientAddress.toLowerCase());
    if (!ok) {
      return {
        ok: false,
        code: "recipient_not_allowlisted",
        message: `Recipient ${plan.recipientAddress} not in ALLOWLIST_RECIPIENTS`,
      };
    }
  }
  return { ok: true };
}
