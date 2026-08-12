# ONBOARDING — Zero → first KeeperHub onchain tx

Bounty target: **Best Onboarding UX Improvement** (stackable with Grand Prize).

This is the path we wish the docs had as a single page, plus friction notes from a fresh account on hackathon day.

## Fast path (≈15 minutes)

1. Sign up at [app.keeperhub.com](https://app.keeperhub.com) — org Turnkey wallet is provisioned automatically.  
2. Avatar (top-right) → **API Keys** → **Organisation** → **New API Key**.  
   - Copy `kh_...` immediately (shown once).  
   - Do **not** use User/`wfb_` keys for MCP or Direct Execution.  
3. Fund the org wallet on a **testnet** (Base Sepolia `84532` recommended).  
   - Wallet address is shown next to the avatar / wallet chip.  
   - Faucet: [CDP Faucet](https://portal.cdp.coinbase.com/products/faucet) or [Alchemy Base Sepolia](https://www.alchemy.com/faucets/base-sepolia).  
4. Clone this starter:

```bash
cp .env.example .env
# KEEPERHUB_API_KEY=kh_...
npm install
npm run status
npm run demo
```

5. Keep the printed Basescan URL — that is your submission “transaction link”.

## Safe write sequence (copy/paste mental model)

```
policy gate
  → POST /api/execute/transfer { ..., simulate: true }
  → require success && !wouldRevert
  → POST /api/execute/transfer { ... } + Idempotency-Key
  → GET  /api/execute/{id}/status until completed|failed
  → save transactionLink
```

MossKeep implements exactly this in `src/agent.ts`.

## Friction we hit (actionable)

| Friction | Impact | Proposed fix |
| --- | --- | --- |
| API Keys live under avatar, not sidebar | New builders search Settings and miss it | Add **API Keys** under org switcher + Hub “Getting started” card |
| `kh_` vs `wfb_` naming is easy to mix up | MCP calls 401 with wrong key type | Label tabs “Organisation (MCP / REST)” vs “User (webhooks only)” |
| Fresh org wallet has **0** testnet balance | First `simulate`/broadcast fails on insufficient funds | One-click “Fund testnet” deep-link beside wallet chip |
| Docs split across MCP / Direct Execution / Agent quickstart | Slow time-to-first-tx | Single “Zero → verified tx” checklist (this file) as official starter |
| Idempotency rules are excellent but dense | Agents double-broadcast on naive UUID-per-retry | Ship a 10-line “stable key” snippet in the transfer API page hero |

## Starter template layout

```
mosskeep/
  src/agent.ts      # last-mile loop
  src/keeperhub.ts  # thin REST client
  src/policy.ts     # local spend / allowlist gates
  src/audit.ts      # JSONL audit trail
  src/cli.ts        # status | demo | transfer
```

## Mergeable contribution ideas

- Upstream a `examples/mosskeep-starter` into KeeperHub docs  
- Hub empty-state CTA: “Run your first agent transfer” → this README  
- CLI flag in `kh` (if revived) mirroring `npm run demo`  

## Contact

Leo — MossKeep / Agents Onchain submission
