import { fetchPoolRisk, KNOWN_POOLS } from './blend.js';
const id = KNOWN_POOLS[process.argv[2]] || process.argv[2] || KNOWN_POOLS.fixed;
console.log(JSON.stringify(await fetchPoolRisk(id), null, 2));
