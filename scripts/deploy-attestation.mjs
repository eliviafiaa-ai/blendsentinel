import fs from 'node:fs'; import crypto from 'node:crypto';
import { Keypair, rpc, TransactionBuilder, Networks, Operation, Address, nativeToScVal, xdr, hash } from '@stellar/stellar-sdk';
try { for (const l of fs.readFileSync(new URL('../.env.testnet', import.meta.url), 'utf8').split('\n')) { const m = l.match(/^([A-Z_]+)=(.*)$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2]; } } catch {}
const server = new rpc.Server('https://soroban-testnet.stellar.org');
const kp = Keypair.fromSecret(process.env.SELLER_SECRET);
const wasm = fs.readFileSync(new URL('../contracts/attestation/target/wasm32v1-none/release/attestation.wasm', import.meta.url));
async function send(op) {
  for (let i = 0; i < 8; i++) {
    try {
      const acc = await server.getAccount(kp.publicKey());
      let tx = new TransactionBuilder(acc, { fee: '1000000', networkPassphrase: Networks.TESTNET }).addOperation(op).setTimeout(120).build();
      tx = await server.prepareTransaction(tx); tx.sign(kp);
      const sent = await server.sendTransaction(tx); console.log('sent', sent.hash, sent.status);
      for (let j = 0; j < 30; j++) { const r = await server.getTransaction(sent.hash); if (r.status !== 'NOT_FOUND') { console.log('result', r.status); return { hash: sent.hash, r }; } await new Promise(s => setTimeout(s, 2000)); }
    } catch (e) { console.log('retry', i, String(e.message || e).slice(0, 120)); await new Promise(s => setTimeout(s, 3000)); }
  } throw new Error('send failed');
}
const up = await send(Operation.uploadContractWasm({ wasm }));
const wasmHash = hash(wasm);
console.log('wasmHash', wasmHash.toString('hex'));
const salt = crypto.randomBytes(32);
const dep = await send(Operation.createCustomContract({ address: new Address(kp.publicKey()), wasmHash, salt }));
const contractId = Address.fromScVal(dep.r.returnValue).toString();
console.log('CONTRACT_ID', contractId);
// attest Fixed v2.1 grade D score 48 with report hash
const reportHash = crypto.createHash('sha256').update('fixed-v2.1:D:48').digest();
const att = await send(Operation.invokeContractFunction({ contract: contractId, function: 'attest', args: [new Address(kp.publicKey()).toScVal(), nativeToScVal('CBAKAZUEJBAFA2DCGBRS2WKJT3FNIMJBHTFL76AY7XMAVEINQNNIQWAO', { type: 'string' }), nativeToScVal('D', { type: 'string' }), nativeToScVal(48, { type: 'u32' }), xdr.ScVal.scvBytes(reportHash)] }));
console.log('ATTEST_TX', att.hash);
fs.writeFileSync(new URL('../PROOF.md', import.meta.url), `# Proof (testnet)\n- x402 settlement tx: cd541021e3a54eeba5af05abb052f3bc190fe92b839c5c1d0e40b476db047b44\n- Attestation contract: ${contractId}\n- Wasm hash: ${wasmHash.toString('hex')}\n- Attest tx: ${att.hash}\n- Seller: ${kp.publicKey()}\n`);
