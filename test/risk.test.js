import test from 'node:test'; import assert from 'node:assert';
import { scorePool } from '../src/risk.js';
const base = { timestamp: 1000000, status: 0, totalBorrowedUsd: 100, backstopUsd: 10, q4wPercentage: 0.05,
  reserves: [{ utilization: 0.5, oracleAgeSec: 60, priceUsd: 1, borrowedUsd: 50, emissionExpirations: [1000000 + 30 * 86400] },
             { utilization: 0.4, oracleAgeSec: 60, priceUsd: 1, borrowedUsd: 50, emissionExpirations: [] }] };
test('healthy pool grades A', () => { const r = scorePool(base); assert.equal(r.grade, 'A'); assert.equal(r.score, 100); });
test('deterministic', () => assert.deepEqual(scorePool(base), scorePool(base)));
test('thin backstop + high util drops grade', () => { const r = scorePool({ ...base, backstopUsd: 0.5, reserves: base.reserves.map(x => ({ ...x, utilization: 0.96 })) }); assert.ok(r.score <= 45); assert.ok(r.signals.some(s => s.code === 'BACKSTOP_THIN')); });
test('stale oracle penalized', () => { const r = scorePool({ ...base, reserves: base.reserves.map(x => ({ ...x, oracleAgeSec: 7200 })) }); assert.ok(r.signals.some(s => s.code === 'ORACLE_STALE')); });
test('concentration HHI', () => { const r = scorePool({ ...base, reserves: [{ ...base.reserves[0], borrowedUsd: 99 }, { ...base.reserves[1], borrowedUsd: 1 }] }); assert.ok(r.metrics.borrowHHI > 0.9); });
test('inactive pool penalized', () => assert.ok(scorePool({ ...base, status: 3 }).signals.some(s => s.code === 'POOL_NOT_ACTIVE')));
