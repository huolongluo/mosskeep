# MossKeep — DoraHacks Submission

## Project name

MossKeep

## One-line pitch

Policy-gated last-mile agent: simulate first, then execute real onchain transfers **only through KeeperHub**.

## What we built

A TypeScript CLI agent that:

1. Builds a transfer plan from CLI args  
2. Enforces local policy (`MAX_NATIVE_TRANSFER`, optional allowlist)  
3. Calls KeeperHub Direct Execution with `simulate: true`  
4. Broadcasts the **same** body with a stable Idempotency-Key  
5. Polls execution status and prints the explorer proof  
6. Writes a local JSONL audit trail (`audit/events.jsonl`)

## Why KeeperHub is essential

Without KeeperHub there is no last mile: MossKeep never holds keys. Signing, gas handling, and retries stay in KeeperHub / Turnkey. The agent only decides + gates + observes.

## KeeperHub surfaces

- Organisation API key (`kh_`)  
- `POST /api/execute/transfer` (simulate + broadcast)  
- `GET /api/execute/{id}/status`  
- Org Turnkey wallet integration  

## Demo checklist

- [x] Public GitHub repo + README  
- [x] Demo video (agent status → demo → explorer tx)  
- [x] Transaction link executed via KeeperHub  
- [x] Onboarding teardown for bounty (`ONBOARDING.md`)  

## Commands

```bash
npm run status
npm run demo
npm run transfer -- <to> <amount> [chainId]
```

## Team

- Leo — product + agent

## Links

- GitHub: https://github.com/huolongluo/mosskeep
- Demo video (YouTube): https://youtu.be/wsSvAFF-BV8
- Demo video (GitHub backup): https://github.com/huolongluo/mosskeep/raw/main/submission-assets/mosskeep-demo.mp4
- Onchain tx: https://sepolia.basescan.org/tx/0xad3061ead2b0f37e02f6c13aa653ec602565b9a2797e3f96fcd2346486d8fdda
- Execution ID: `ocnfxehxdjcr4evwhk2rn`
- Org wallet: `0xA3157FFcBA658eEdA7b6fcFca13B559a30f64F5d`
- Chain: Base Sepolia (`84532`)
- Flow: policy → KeeperHub simulate → broadcast → `completed`
