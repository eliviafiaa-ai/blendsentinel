#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, Address, BytesN, Env, String};
#[contracttype] #[derive(Clone)]
pub struct Attestation { pub pool_id: String, pub grade: String, pub score: u32, pub report_hash: BytesN<32>, pub timestamp: u64, pub attester: Address }
#[contract] pub struct BlendSentinelAttestation;
#[contractimpl]
impl BlendSentinelAttestation {
    pub fn attest(env: Env, attester: Address, pool_id: String, grade: String, score: u32, report_hash: BytesN<32>) {
        attester.require_auth();
        let a = Attestation { pool_id: pool_id.clone(), grade, score, report_hash, timestamp: env.ledger().timestamp(), attester };
        env.storage().persistent().set(&pool_id, &a);
        env.storage().persistent().extend_ttl(&pool_id, 100_000, 500_000);
    }
    pub fn get(env: Env, pool_id: String) -> Option<Attestation> { env.storage().persistent().get(&pool_id) }
}
