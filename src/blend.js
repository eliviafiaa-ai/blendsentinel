import { PoolV2, PoolEstimate, Backstop, BackstopPoolV2, BackstopPoolEst } from '@blend-capital/blend-sdk';
import { scorePool } from './risk.js';
export const MAINNET = { rpc: process.env.BLEND_RPC || 'https://mainnet.sorobanrpc.com', passphrase: 'Public Global Stellar Network ; September 2015' };
export const KNOWN_POOLS = {
  fixed: 'CBAKAZUEJBAFA2DCGBRS2WKJT3FNIMJBHTFL76AY7XMAVEINQNNIQWAO', // Fixed v2.1
  fixedV2: 'CAJJZSGMMM3PD7N33TAPHGBUGTB43OC73HVIK2L2G6BNGGGYOSSYBXBD',
  yieldblox: 'CCCCIQSDILITHMM7PBSLVDT5MISSY7R26MNZXCX4H7J5JQ5FPIYOGYFS',
};
export async function fetchPoolRisk(poolId) {
  const pool = await PoolV2.load(MAINNET, poolId);
  const oracle = await pool.loadOracle();
  const est = PoolEstimate.build(pool.reserves, oracle);
  const now = Math.floor(Date.now() / 1000);
  const reserves = [...pool.reserves.values()].map(r => {
    const price = oracle.getPriceFloat(r.assetId);
    const pd = oracle.prices.get(r.assetId);
    const supply = r.totalSupplyFloat();
    const borrowed = Number(r.totalLiabilities()) / 10 ** r.config.decimals;
    return {
      assetId: r.assetId, index: r.config.index, utilization: r.getUtilizationFloat(),
      borrowApr: r.borrowApr, supplyApr: r.supplyApr, priceUsd: price ?? null,
      oracleAgeSec: pd ? Math.max(0, now - pd.timestamp) : null,
      supply, borrowed, supplyUsd: price ? supply * price : 0, borrowedUsd: price ? borrowed * price : 0,
      cFactor: r.getCollateralFactor(), enabled: r.config.enabled,
      emissionExpirations: [r.borrowEmissions?.expiration, r.supplyEmissions?.expiration].filter(Boolean),
    };
  });
  let backstopUsd = 0, q4wPercentage = 0, backstop = null;
  try {
    const bs = await Backstop.load(MAINNET, pool.metadata.backstop);
    const bp = await BackstopPoolV2.load(MAINNET, pool.metadata.backstop, poolId);
    const be = BackstopPoolEst.build(bs.backstopToken, bp.poolBalance);
    backstopUsd = be.totalSpotValue; q4wPercentage = be.q4wPercentage;
    backstop = { id: pool.metadata.backstop, blnd: be.blnd, usdc: be.usdc, totalSpotValueUsd: be.totalSpotValue, q4wPercentage: be.q4wPercentage };
  } catch (e) { backstop = { id: pool.metadata.backstop, error: String(e.message || e).slice(0, 160) }; }
  const snap = { timestamp: now, status: pool.metadata.status, reserves, totalBorrowedUsd: est.totalBorrowed, backstopUsd, q4wPercentage };
  return {
    poolId, name: pool.metadata.name, status: pool.metadata.status, oracleId: pool.metadata.oracle,
    latestLedger: pool.metadata.latestLedger, timestamp: now,
    totalSupplyUsd: est.totalSupply, totalBorrowedUsd: est.totalBorrowed, avgBorrowApy: est.avgBorrowApy,
    reserves, backstop, risk: scorePool(snap),
  };
}
