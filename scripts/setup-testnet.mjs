// Testnet-only setup: seller + buyer, friendbot, USDC trustlines, buyer swaps XLM->USDC on testnet DEX.
import { Keypair, Horizon, TransactionBuilder, Networks, Operation, Asset } from '@stellar/stellar-sdk';
import fs from 'node:fs';
const H = new Horizon.Server('https://horizon-testnet.stellar.org');
const USDC = new Asset('USDC', 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5');
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); async function f2(url,opt){for(let i=0;i<6;i++){try{return await fetch(url,opt)}catch(e){console.log('retry',i,e.cause?.code||e.message);await sleep(2000)}} throw new Error('fetch failed '+url)} async function fund(kp){ const r=await f2(`https://friendbot.stellar.org/?addr=${kp.publicKey()}`); console.log('friendbot',kp.publicKey(),r.status); }
async function submit(kp, ops){ const a=await (await f2(`https://horizon-testnet.stellar.org/accounts/${kp.publicKey()}`)).json(); const {Account}=await import('@stellar/stellar-sdk'); const acc=new Account(kp.publicKey(),a.sequence); const tx=new TransactionBuilder(acc,{fee:'10000',networkPassphrase:Networks.TESTNET}); ops.forEach(o=>tx.addOperation(o)); const t=tx.setTimeout(120).build(); t.sign(kp); const r=await f2('https://horizon-testnet.stellar.org/transactions',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({tx:t.toXDR()})}); const res=await r.json(); console.log('tx',res.hash||JSON.stringify(res).slice(0,300)); if(!res.hash) throw new Error('submit failed'); return res; }
const seller=Keypair.random(), buyer=Keypair.random();
await fund(seller); await fund(buyer);
await submit(seller,[Operation.changeTrust({asset:USDC})]);
await submit(buyer,[Operation.changeTrust({asset:USDC})]);
// path payment strict receive 1 USDC, send max 100 XLM
await submit(buyer,[Operation.pathPaymentStrictReceive({sendAsset:Asset.native(),sendMax:'100',destination:buyer.publicKey(),destAsset:USDC,destAmount:'1',path:[]})]);
const acc=await (await f2(`https://horizon-testnet.stellar.org/accounts/${buyer.publicKey()}`)).json();
console.log('buyer balances',acc.balances);
fs.writeFileSync(new URL('../.env.testnet',import.meta.url),`SELLER_SECRET=${seller.secret()}\nSELLER_PUBLIC=${seller.publicKey()}\nBUYER_SECRET=${buyer.secret()}\nBUYER_PUBLIC=${buyer.publicKey()}\n`,{mode:0o600});
console.log('seller',seller.publicKey(),'buyer',buyer.publicKey());
