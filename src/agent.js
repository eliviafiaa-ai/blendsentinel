// Agent client: pays 0.01 testnet USDC via x402, prints risk grade. Spend cap enforced client-side.
import fs from 'node:fs';
import { wrapFetchWithPaymentFromConfig, decodePaymentResponseHeader } from '@x402/fetch';
import { ExactStellarScheme } from '@x402/stellar/exact/client';
try { for (const l of fs.readFileSync(new URL('../.env.testnet', import.meta.url), 'utf8').split('\n')) { const m = l.match(/^([A-Z_]+)=(.*)$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2]; } } catch {}
const base = process.env.API_URL || 'http://127.0.0.1:4021';
const pool = process.argv[2] || 'fixed';
// 1) read challenge unpaid
const probe = await fetch(`${base}/risk/${pool}`);
console.log('unpaid status', probe.status);
const hdr = probe.headers.get('payment-required');
if (hdr) { const req = JSON.parse(Buffer.from(hdr, 'base64').toString()); console.log('challenge', JSON.stringify(req).slice(0, 500)); const amt = Number(req.accepts?.[0]?.amount || 0); if (amt > 100000) throw new Error(`refusing: amount ${amt} > cap 0.01 USDC`); }
// 2) pay + retry
const { createEd25519Signer } = await import('@x402/stellar');
const kp = createEd25519Signer(process.env.BUYER_SECRET, 'stellar:testnet');
const fetchPay = wrapFetchWithPaymentFromConfig(fetch, { schemes: [{ network: 'stellar:testnet', client: new ExactStellarScheme(kp) }] });
const res = await fetchPay(`${base}/risk/${pool}`);
console.log('paid status', res.status);
const pr = res.headers.get('payment-response');
if (pr) console.log('payment-response', JSON.stringify(decodePaymentResponseHeader(pr)));
const data = await res.json();
console.log(JSON.stringify({ pool: data.name, grade: data.risk?.grade, score: data.risk?.score, signals: data.risk?.signals, totalSupplyUsd: data.totalSupplyUsd, totalBorrowedUsd: data.totalBorrowedUsd }, null, 2));
