import { getAddress } from "viem";
import type { AppConfig } from "./config.js";
import { AuditLog } from "./audit.js";
import {
  KeeperHubClient,
  freshTaskId,
  stableTransferKey,
  type ExecutionStatus,
  type SimulateResult,
} from "./keeperhub.js";
import { evaluateTransferPolicy, type PlannedTransfer } from "./policy.js";

export type TransferReceipt = {
  plan: PlannedTransfer;
  simulation: SimulateResult;
  executionId?: string;
  final?: ExecutionStatus;
  skippedBroadcast: boolean;
  explorerUrl?: string;
};

export class MossKeepAgent {
  readonly client: KeeperHubClient;
  readonly audit: AuditLog;

  constructor(private readonly cfg: AppConfig) {
    this.client = new KeeperHubClient(cfg);
    this.audit = new AuditLog();
  }

  async status() {
    const [wallet, chains, integrations] = await Promise.all([
      this.client.getWalletAddress(),
      this.client.listChains(),
      this.client.listIntegrations(),
    ]);
    const enabledTestnets = chains.filter((c) => {
      const enabled = c.isEnabled !== false;
      const testnet = c.isTestnet === true || String(c.name ?? "").toLowerCase().includes("sepolia");
      return enabled && testnet;
    });
    return {
      wallet,
      dryRun: this.cfg.dryRun,
      defaultChainId: this.cfg.defaultChainId,
      maxNativeTransfer: this.cfg.maxNativeTransfer,
      allowlistCount: this.cfg.allowlistRecipients.length,
      integrations: integrations.length,
      sampleTestnets: enabledTestnets.slice(0, 8).map((c) => ({
        name: c.name ?? c.label,
        chainId: c.chainId ?? c.numericChainId,
      })),
    };
  }

  /**
   * Last-mile loop: policy → simulate → (optional) broadcast → poll → receipt.
   * Execution always goes through KeeperHub Direct Execution API.
   */
  async transferNative(input: {
    to: string;
    amount: string;
    chainId?: number;
    reason?: string;
    taskId?: string;
    forceBroadcast?: boolean;
  }): Promise<TransferReceipt> {
    const recipientAddress = getAddress(input.to);
    const plan: PlannedTransfer = {
      kind: "transfer",
      chainId: input.chainId ?? this.cfg.defaultChainId,
      recipientAddress,
      amount: input.amount,
      reason: input.reason ?? "mosskeep transfer",
    };

    this.audit.write("plan", { plan });

    const policy = evaluateTransferPolicy(this.cfg, plan);
    this.audit.write("policy", policy);
    if (!policy.ok) {
      throw new Error(`Policy blocked: ${policy.code} — ${policy.message}`);
    }

    const body = {
      chainId: plan.chainId,
      recipientAddress: plan.recipientAddress,
      amount: plan.amount,
    };

    const simulation = await this.client.simulateTransfer(body);
    this.audit.write("simulate", { simulation });

    if (!simulation.success || simulation.wouldRevert === true) {
      throw new Error(
        `Simulation failed/reverted: ${JSON.stringify(simulation).slice(0, 500)}`,
      );
    }

    const skip = this.cfg.dryRun && !input.forceBroadcast;
    if (skip) {
      this.audit.write("broadcast_skipped", { dryRun: true });
      return { plan, simulation, skippedBroadcast: true };
    }

    const taskId = input.taskId ?? freshTaskId();
    const idempotencyKey = stableTransferKey({
      taskId,
      chainId: plan.chainId,
      recipientAddress: plan.recipientAddress,
      amount: plan.amount,
    });

    this.audit.write("broadcast_start", { taskId, idempotencyKey });
    const accepted = await this.client.executeTransfer(body, idempotencyKey);
    this.audit.write("broadcast_accepted", { accepted });

    let final: ExecutionStatus | undefined;
    if (accepted.executionId) {
      if (accepted.status === "completed" || accepted.status === "failed") {
        final = accepted as ExecutionStatus;
      } else {
        final = await this.client.waitForExecution(accepted.executionId);
      }
    }

    this.audit.write("broadcast_final", { final });

    const explorerUrl =
      final?.transactionLink ??
      accepted.transactionLink ??
      (final?.transactionHash
        ? explorerFor(plan.chainId, final.transactionHash)
        : undefined);

    return {
      plan,
      simulation,
      executionId: accepted.executionId,
      final,
      skippedBroadcast: false,
      explorerUrl,
    };
  }

  /** Demo path: tiny self-transfer on default testnet (proves last-mile via KeeperHub). */
  async demoSelfTransfer(amount = "0.0001"): Promise<TransferReceipt> {
    const wallet = await this.client.getWalletAddress();
    return this.transferNative({
      to: wallet,
      amount,
      reason: "mosskeep demo self-transfer via KeeperHub",
    });
  }
}

function explorerFor(chainId: number, hash: string): string | undefined {
  const map: Record<number, string> = {
    1: "https://etherscan.io/tx/",
    11155111: "https://sepolia.etherscan.io/tx/",
    8453: "https://basescan.org/tx/",
    84532: "https://sepolia.basescan.org/tx/",
  };
  const base = map[chainId];
  return base ? `${base}${hash}` : undefined;
}
