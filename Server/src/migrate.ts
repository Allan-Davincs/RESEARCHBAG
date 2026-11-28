import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Pool } from 'pg';

async function main() {
  if (!process.env.DIRECT_URL) throw new Error('DIRECT_URL is required for migrations');
  const pool = new Pool({ connectionString: process.env.DIRECT_URL });
  try {
    const sql = await readFile(join(process.cwd(), 'src', 'schema.sql'), 'utf8');
    await pool.query(sql);
    console.log('Applied schema.sql');
  } finally {
    await pool.end();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
