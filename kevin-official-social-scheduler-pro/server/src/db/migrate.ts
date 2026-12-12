import { initDatabase, persistDb } from './database';
import { config } from '../config';

async function migrate() {
  console.log('Running database schema migration...');
  await initDatabase();
  persistDb();
  console.log(`Database ready at: ${config.sqlitePath}`);
}

migrate().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
