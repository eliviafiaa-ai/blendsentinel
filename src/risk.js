// Deterministic Blend pool risk scoring. Pure function: same input -> same grade.
export function scorePool(s) {
  const signals = [];
  let score = 100;
  const pen = (pts, code, detail) => { score -= pts; signals.push({ code, points: -pts, detail }); };
  // Utilization: worst reserve
  const maxUtil = Math.max(0, ...s.reserves.map(r => r.utilization));
  if (maxUtil > 0.95) pen(30, 'UTIL_CRITICAL', `max utilization ${(maxUtil*100).toFixed(1)}%`);
  else if (maxUtil > 0.90) pen(20, 'UTIL_HIGH', `max utilization ${(maxUtil*100).toFixed(1)}%`);
  else if (maxUtil > 0.80) pen(10, 'UTIL_ELEVATED', `max utilization ${(maxUtil*100).toFixed(1)}%`);
  else if (maxUtil > 0.70) pen(5, 'UTIL_MODERATE', `max utilization ${(maxUtil*100).toFixed(1)}%`);
  // Backstop coverage = backstop USD / borrowed USD; Q4W share
  const cov = s.totalBorrowedUsd > 0 ? s.backstopUsd / s.totalBorrowedUsd : 1;
  if (cov < 0.01) pen(25, 'BACKSTOP_THIN', `backstop coverage ${(cov*100).toFixed(2)}% of borrows`);
  else if (cov < 0.03) pen(15, 'BACKSTOP_LOW', `backstop coverage ${(cov*100).toFixed(2)}% of borrows`);
  else if (cov < 0.05) pen(8, 'BACKSTOP_MODEST', `backstop coverage ${(cov*100).toFixed(2)}% of borrows`);
  if (s.q4wPercentage > 0.5) pen(15, 'Q4W_HIGH', `${(s.q4wPercentage*100).toFixed(1)}% of backstop queued for withdrawal`);
  else if (s.q4wPercentage > 0.25) pen(8, 'Q4W_ELEVATED', `${(s.q4wPercentage*100).toFixed(1)}% of backstop queued`);
  // Oracle staleness (seconds, worst reserve)
  const stale = Math.max(0, ...s.reserves.map(r => r.oracleAgeSec ?? 0));
  if (stale > 3600) pen(20, 'ORACLE_STALE', `oldest oracle price ${stale}s`);
  else if (stale > 900) pen(10, 'ORACLE_AGING', `oldest oracle price ${stale}s`);
  else if (stale > 300) pen(4, 'ORACLE_SLOW', `oldest oracle price ${stale}s`);
  if (s.reserves.some(r => r.priceUsd == null)) pen(15, 'ORACLE_MISSING', 'a reserve has no oracle price');
  // Concentration: HHI of borrowed USD across reserves
  const tot = s.reserves.reduce((a, r) => a + (r.borrowedUsd || 0), 0);
  const hhi = tot > 0 ? s.reserves.reduce((a, r) => a + ((r.borrowedUsd || 0) / tot) ** 2, 0) : 0;
  if (hhi > 0.8) pen(12, 'CONCENTRATION_HIGH', `borrow HHI ${hhi.toFixed(2)}`);
  else if (hhi > 0.5) pen(6, 'CONCENTRATION_MODERATE', `borrow HHI ${hhi.toFixed(2)}`);
  // Emissions expiring soon / absent
  const now = s.timestamp;
  const exp = s.reserves.flatMap(r => r.emissionExpirations || []);
  if (exp.length && Math.min(...exp) - now < 7 * 86400) pen(5, 'EMISSIONS_EXPIRING', 'emissions expire within 7d');
  if (!exp.length) pen(3, 'NO_EMISSIONS', 'no active emissions');
  // Pool status (0=active in Blend v2)
  if (s.status !== 0) pen(20, 'POOL_NOT_ACTIVE', `pool status ${s.status}`);
  score = Math.max(0, Math.min(100, Math.round(score)));
  const grade = score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 55 ? 'C' : score >= 40 ? 'D' : 'E';
  return { score, grade, signals, metrics: { maxUtilization: maxUtil, backstopCoverage: cov, q4wPercentage: s.q4wPercentage, oracleMaxAgeSec: stale, borrowHHI: hhi } };
}
