import express from 'express';
import fs from 'node:fs';
import { paymentMiddleware, x402ResourceServer } from '@x402/express';
import { HTTPFacilitatorClient } from '@x402/core/server';
import { ExactStellarScheme } from '@x402/stellar/exact/server';
import { fetchPoolRisk, KNOWN_POOLS } from './blend.js';
// load .env.testnet if present (never committed)
try { for (const l of fs.readFileSync(new URL('../.env.testnet', import.meta.url), 'utf8').split('\n')) { const m = l.match(/^([A-Z_]+)=(.*)$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2]; } } catch {}
const app = express();
const payTo = process.env.SELLER_PUBLIC;
if (!payTo) throw new Error('SELLER_PUBLIC required');
const facilitator = new HTTPFacilitatorClient({ url: process.env.FACILITATOR_URL || 'https://channels.openzeppelin.com/x402/testnet', createAuthHeaders: async () => ({ verify: { Authorization: `Bearer ${process.env.FACILITATOR_API_KEY}` }, settle: { Authorization: `Bearer ${process.env.FACILITATOR_API_KEY}` }, supported: { Authorization: `Bearer ${process.env.FACILITATOR_API_KEY}` } }) });
const server = new x402ResourceServer(facilitator).register('stellar:testnet', new ExactStellarScheme());
app.use(paymentMiddleware({ 'GET /risk/:poolId': { accepts: [{ scheme: 'exact', price: '$0.01', network: 'stellar:testnet', payTo }], description: 'Blend pool risk report (A-E) from live mainnet data' } }, server));
app.get('/health', (req, res) => res.json({ ok: true, pools: Object.keys(KNOWN_POOLS) }));
app.get('/risk/:poolId', async (req, res) => {
  try { res.json(await fetchPoolRisk(KNOWN_POOLS[req.params.poolId] || req.params.poolId)); }
  catch (e) { res.status(502).json({ error: String(e.message || e).slice(0, 200) }); }
});
app.use(express.static(new URL('../public', import.meta.url).pathname));
const port = process.env.PORT || 4021;
app.listen(port, () => console.log(`BlendSentinel on :${port} payTo=${payTo}`));
