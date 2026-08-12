# MossKeep

Policy-gated **last-mile** onchain agent. It decides under local policy, **simulates**, then executes **only through KeeperHub** — so the agent never holds a private key.

Built for [KeeperHub — Agents Onchain Hackathon](https://dorahacks.io/hackathon/agents-onchain/detail).

**Also competing for Best Onboarding UX Improvement ($1k, stackable):**  
→ [ONBOARDING.md](./ONBOARDING.md) — zero → first KeeperHub tx checklist + friction teardown with proposed fixes + runnable starter.

## Why this wins the “last mile”

Most agent demos stop at reasoning. MossKeep’s product is the handoff:

1. **Plan** — structured transfer intent  
2. **Policy** — max amount + optional recipient allowlist  
3. **Simulate** — `POST /api/execute/transfer` with `simulate: true`  
4. **Broadcast** — same body + stable `Idempotency-Key`  
5. **Receipt** — poll status → explorer URL + local `audit/events.jsonl`

## Quick start

```bash
cp .env.example .env
# put your Organisation kh_ key in .env
npm install
npm run status
```

Fund the org Turnkey wallet (printed by `status`) on **Base Sepolia**, then:

```bash
npm run demo
# or
npm run transfer -- 0xRecipient 0.0001 84532
```

`DRY_RUN=true` stops after a successful simulation.

## KeeperHub surfaces used

| Surface | How MossKeep uses it |
| --- | --- |
| Organisation API key (`kh_`) | Auth for all calls |
| Direct Execution API | `simulate` → transfer → status poll |
| Turnkey org wallet | Signing stays inside KeeperHub |
| Idempotency keys | Stable SHA-256 key per intent (no double-spend on retry) |
| Audit trail | Local JSONL mirrors trigger → sim → tx |

## Demo script (≤2 min)

1. `npm run status` — show org wallet + policy knobs  
2. `npm run demo` — self-transfer `0.0001` ETH on Base Sepolia  
3. Open the printed Basescan link — onchain proof for submission  

## Onboarding UX bounty

See [ONBOARDING.md](./ONBOARDING.md) for a zero→first-tx teardown and starter notes.

## Security

- Private keys never leave KeeperHub / Turnkey  
- Local policy is a hard gate before any write  
- Prefer testnets; keep `MAX_NATIVE_TRANSFER` tiny on mainnet  

## License

MIT
