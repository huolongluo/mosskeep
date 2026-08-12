#!/usr/bin/env node
import { config } from "./config.js";
import { MossKeepAgent } from "./agent.js";

function usage() {
  console.log(`MossKeep — last-mile onchain agent via KeeperHub

Usage:
  npm run status
  npm run demo                 # self-transfer tiny amount on DEFAULT_CHAIN_ID
  npm run transfer -- <to> <amount> [chainId]

Env:
  KEEPERHUB_API_KEY   organisation kh_ key
  DEFAULT_CHAIN_ID    default 84532 (Base Sepolia)
  MAX_NATIVE_TRANSFER default 0.01
  DRY_RUN             true = simulate only
`);
}

async function main() {
  const [cmd, ...args] = process.argv.slice(2);
  if (!cmd || cmd === "-h" || cmd === "--help") {
    usage();
    return;
  }

  const agent = new MossKeepAgent(config);

  if (cmd === "status") {
    const s = await agent.status();
    console.log(JSON.stringify(s, null, 2));
    return;
  }

  if (cmd === "demo") {
    console.log("→ policy check");
    console.log("→ KeeperHub simulate");
    console.log("→ KeeperHub broadcast (unless DRY_RUN)");
    const receipt = await agent.demoSelfTransfer(args[0] ?? "0.0001");
    printReceipt(receipt);
    return;
  }

  if (cmd === "transfer") {
    const [to, amount, chainId] = args;
    if (!to || !amount) {
      usage();
      process.exit(1);
    }
    const receipt = await agent.transferNative({
      to,
      amount,
      chainId: chainId ? Number(chainId) : undefined,
    });
    printReceipt(receipt);
    return;
  }

  usage();
  process.exit(1);
}

function printReceipt(receipt: Awaited<ReturnType<MossKeepAgent["transferNative"]>>) {
  console.log("\n=== MossKeep Receipt ===");
  console.log(
    JSON.stringify(
      {
        plan: receipt.plan,
        simulation: {
          success: receipt.simulation.success,
          wouldRevert: receipt.simulation.wouldRevert,
          status: receipt.simulation.status,
          estimatedGas: receipt.simulation.estimatedGas,
        },
        executionId: receipt.executionId,
        finalStatus: receipt.final?.status,
        txHash: receipt.final?.transactionHash,
        explorerUrl: receipt.explorerUrl,
        skippedBroadcast: receipt.skippedBroadcast,
      },
      null,
      2,
    ),
  );
  if (receipt.explorerUrl) {
    console.log(`\nOnchain proof: ${receipt.explorerUrl}`);
  }
}

main().catch((err) => {
  console.error("\nMossKeep failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
