import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { db, pool } from './index';

await migrate(db, { migrationsFolder: process.env.MIGRATIONS_DIR ?? './drizzle' });
await pool.end();
console.log('Base de données à jour.');
