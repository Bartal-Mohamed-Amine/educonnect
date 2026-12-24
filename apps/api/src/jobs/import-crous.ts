import { pool } from '../db';
import { CROUS_URL, parseCrous, saveCrous } from './crous';

const response = await fetch(CROUS_URL, { signal: AbortSignal.timeout(60_000) });
if (!response.ok) throw new Error(`Source indisponible (${response.status}).`);
console.log(`${await saveCrous(parseCrous(await response.json()))} restaurants importés.`);
await pool.end();
