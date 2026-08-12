# MossKeep — Demo Video Pack

用途：录制约 2 分钟演示，并把文案贴到 YouTube / DoraHacks Demo video。

## 视频标题

```text
MossKeep — Last-Mile Onchain Agent via KeeperHub (Base Sepolia)
```

## YouTube / 平台 Description

```text
MossKeep is a policy-gated last-mile agent: it plans under local spend limits, simulates, then executes real transfers only through KeeperHub — the agent never holds a private key.

Hackathon: KeeperHub — Agents Onchain (DoraHacks)
Grand Prize + Best Onboarding UX Improvement bounty

🔗 GitHub
https://github.com/huolongluo/mosskeep

🔗 Onchain proof (KeeperHub Direct Execution → Base Sepolia)
https://sepolia.basescan.org/tx/0xad3061ead2b0f37e02f6c13aa653ec602565b9a2797e3f96fcd2346486d8fdda

🔗 Onboarding teardown
https://github.com/huolongluo/mosskeep/blob/main/ONBOARDING.md

Flow
1. Policy gate (MAX_NATIVE_TRANSFER / allowlist)
2. KeeperHub simulate:true
3. Broadcast with stable Idempotency-Key
4. Poll status → explorer receipt

Timestamps
0:00 Problem — agents decide, last mile is execution
0:25 MossKeep status + org Turnkey wallet
0:55 Simulate → broadcast via KeeperHub
1:25 Basescan proof
1:45 Onboarding bounty notes + close

#KeeperHub #AgentsOnchain #MCP #Base #DoraHacks #Web3
```

## DoraHacks 短说明

```text
~2 min: MossKeep policy → KeeperHub simulate → onchain transfer on Base Sepolia → explorer proof. Repo: https://github.com/huolongluo/mosskeep
```

## 重录

```bash
cd submission-assets && node record-demo.mjs
```

## 已发布链接

- 本地：`submission-assets/mosskeep-demo.mp4` / `.webm`（约 44s）
- GitHub raw：https://github.com/huolongluo/mosskeep/raw/main/submission-assets/mosskeep-demo.mp4
- YouTube：_(upload then paste — DoraHacks 更稳用 YouTube)_
