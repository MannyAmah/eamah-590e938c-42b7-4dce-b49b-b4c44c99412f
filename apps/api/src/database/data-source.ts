import 'reflect-metadata';
import 'dotenv/config';

import { DataSource } from 'typeorm';
import { join } from 'path';

function requiredEnv(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (!v) throw new Error(`Missing required env var: ${name}`);
  return v;
}

const dbType = (requiredEnv('DB_TYPE', 'sqlite') as 'sqlite');
const dbPath = requiredEnv('DB_PATH', join(process.cwd(), 'data', 'dev.db'));

const dataSource = new DataSource({
  type: dbType,
  database: dbPath,

  synchronize: false,
  migrationsRun: false,
  logging: ['error', 'warn'],

  // IMPORTANT: __dirname is src/... when running CLI via ts-node,
  // and dist/... if ever used after build.
  entities: [join(__dirname, 'entities', '*.entity.{ts,js}')],
  migrations: [join(__dirname, 'migrations', '*.{ts,js}')],
});

export default dataSource;