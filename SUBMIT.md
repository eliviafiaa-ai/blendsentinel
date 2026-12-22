# DoraHacks submission package — Stellar Hacks: Full Orbit

Ready-to-paste fields. Deadline: 30 Dec 2026 03:00 WIB (29 Dec 20:00 UTC).
Requirements (from hackathon page): open-source public repo with clear
README, something running on Stellar with contract IDs / tx hashes, clear
run instructions. Demo video optional.

## Project title
BlendSentinel

## Tagline
Paid per-query Blend pool-risk API for AI agents — x402 on Stellar, Soroban attestation.

## Description
AI agents and treasury bots supply to and borrow from lending pools
autonomously, usually blind. BlendSentinel is a risk oracle they pay per
query: for 0.01 USDC via x402 on Stellar testnet, an agent gets a
deterministic A–E risk grade for a live Blend pool before it supplies or
borrows.

It reads live Blend mainnet pools read-only and scores risk from
worst-reserve utilization, backstop coverage and queued-for-withdrawal
share, oracle staleness, borrow concentration (HHI), emissions expiry, and
pool status. The scoring engine is a pure function (same input, same grade)
with unit tests. Grades can be anchored in a Soroban attestation contract
with a SHA-256 hash of the report, making an agent's decision trail
verifiable after the fact.

Proof run: Blend Fixed v2.1 (supply ≈ $91.65M) graded D/48. The x402
payment settled on Stellar testnet, and the grade was attested on-chain.
Mainnet access is read-only; all payments and contracts are testnet.

## Links
- Repo: https://github.com/eliviafiaa-ai/blendsentinel
- Demo: https://eliviafiaa-ai.github.io/blendsentinel/

## Stellar proof (testnet)
- x402 settlement tx: cd541021e3a54eeba5af05abb052f3bc190fe92b839c5c1d0e40b476db047b44
- Attestation contract: CDDLIG2OUXKCE2BQ2OJSA6Y74DNAEZVXZWHWUTFCUNTQKFYOBZ46DMME
- Attest tx: feeb907ece1523fc9107f0b809c5d317fd1e71123be39bc033ac6de6252227e1

## How to run (for judges)
npm i && npm test && node src/cli.js fixed  (free live report)
Paid flow: node scripts/setup-testnet.mjs, add FACILITATOR_API_KEY to
.env.testnet, then npm start + npm run demo. Full instructions in README.

## Team
Solo — zieskaz
