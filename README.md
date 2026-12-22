# BlendSentinel 🛡️

**Paid per-query Blend pool-risk API for AI agents** — built for Stellar Hacks: Full Orbit.

- **Demo:** https://eliviafiaa-ai.github.io/blendsentinel/
- **Repo:** https://github.com/eliviafiaa-ai/blendsentinel

## What it does, and who it is for

AI agents and treasury bots increasingly supply to and borrow from lending pools
autonomously — usually blind. BlendSentinel is a risk oracle they can pay per
query: for **0.01 USDC (x402, Stellar testnet)** an agent gets a deterministic
A–E risk grade for a live Blend pool before it supplies or borrows.

It reads live Blend mainnet pools read-only (`@blend-capital/blend-sdk`) and
scores risk from: worst-reserve utilization, backstop coverage and
queued-for-withdrawal share, oracle staleness/missing prices, borrow
concentration (HHI), emissions expiry, and pool status. Same input → same
grade (pure function, unit-tested). Grades can be anchored in a **Soroban
attestation contract** (testnet) with a SHA-256 hash of the report, so an
agent's decision trail is verifiable after the fact.

Example from the proof run: Blend Fixed v2.1 (supply ≈ $91.65M) graded
**D / 48** — the engine is deliberately unforgiving about thin backstop
coverage and high utilization.

Mainnet access is read-only; all payments and contracts are testnet.
Not financial advice.

## How to run

```bash
npm i
npm test                    # risk engine unit tests (6/6)
node src/cli.js fixed       # free local report from live mainnet data (no payment)
```

Paid API + paying agent (testnet):

```bash
node scripts/setup-testnet.mjs   # creates testnet seller+buyer, friendbot, USDC trustline/swap
                                 # writes .env.testnet (gitignored — never commit it)
# facilitator key: curl https://channels.openzeppelin.com/testnet/gen
#   -> put FACILITATOR_API_KEY in .env.testnet (see .env.example for all names)
npm start                        # API on :4021
npm run demo                     # agent: reads 402 challenge, enforces 0.01 cap, pays, prints grade
```

Environment variables (names only, see `.env.example`): `SELLER_PUBLIC`,
`SELLER_SECRET`, `BUYER_SECRET`, `FACILITATOR_API_KEY`, optional `API_URL`,
`BLEND_RPC`, `PORT`. Secrets belong in `.env.testnet` only — it is
gitignored and must never be committed.

## API

`GET /risk/:poolId` (`fixed` | `fixedV2` | `yieldblox` | contract id) →
HTTP 402 challenge → pay 0.01 testnet USDC via x402 → JSON risk report
(score, grade, signals, metrics). `GET /health` is free.

## Proof (testnet)

- x402 settlement tx: `cd541021e3a54eeba5af05abb052f3bc190fe92b839c5c1d0e40b476db047b44`
- Attestation contract: `CDDLIG2OUXKCE2BQ2OJSA6Y74DNAEZVXZWHWUTFCUNTQKFYOBZ46DMME`
- Attest tx: `feeb907ece1523fc9107f0b809c5d317fd1e71123be39bc033ac6de6252227e1`
- Full details in `PROOF.md`.

## Layout

- `src/risk.js` — deterministic scoring engine (pure, tested)
- `src/blend.js` — live Blend pool data (mainnet, read-only)
- `src/server.js` — x402 paid API
- `src/agent.js` — paying agent client with spend cap
- `contracts/attestation/` — Soroban attestation contract (Rust)
- `public/` — static demo page (GitHub Pages)
