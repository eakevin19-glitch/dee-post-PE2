import fs from 'fs';
import path from 'path';
import initSqlJs, { Database as SqlJsDatabase } from 'sql.js';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../config';

let dbInstance: SqlJsDatabase | null = null;

export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'Asia/Phnom_Penh',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS social_accounts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  platform TEXT NOT NULL,
  account_id TEXT NOT NULL,
  account_name TEXT NOT NULL,
  category TEXT,
  picture_url TEXT,
  encrypted_access_token TEXT NOT NULL,
  token_expires_at TEXT,
  scopes TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  connected_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(user_id, platform, account_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS media_assets (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  filename TEXT NOT NULL,
  original_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  media_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  storage_path TEXT NOT NULL,
  public_url TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  caption TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  scheduled_at TEXT,
  timezone TEXT NOT NULL DEFAULT 'UTC',
  target_account_ids TEXT NOT NULL DEFAULT '[]',
  media_ids TEXT NOT NULL DEFAULT '[]',
  publish_results TEXT NOT NULL DEFAULT '[]',
  error_message TEXT,
  published_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS activity_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  level TEXT NOT NULL DEFAULT 'info',
  action TEXT NOT NULL,
  details TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
`;

export function persistDb(): void {
  if (!dbInstance) return;
  const dir = path.dirname(config.sqlitePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const data = dbInstance.export();
  const tempPath = `${config.sqlitePath}.tmp`;
  fs.writeFileSync(tempPath, Buffer.from(data));
  fs.renameSync(tempPath, config.sqlitePath);
}

export async function initDatabase(): Promise<SqlJsDatabase> {
  if (dbInstance) return dbInstance;

  const SQL = await initSqlJs();
  const dir = path.dirname(config.sqlitePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  if (fs.existsSync(config.sqlitePath)) {
    const fileBuffer = fs.readFileSync(config.sqlitePath);
    dbInstance = new SQL.Database(fileBuffer);
  } else {
    dbInstance = new SQL.Database();
  }

  dbInstance.run(SCHEMA_SQL);
  await seedDefaultAdmin();
  persistDb();
  return dbInstance;
}

async function seedDefaultAdmin(): Promise<void> {
  const existing = queryOne<{ id: string }>('SELECT id FROM users LIMIT 1');
  if (!existing) {
    const id = uuidv4();
    const hash = await bcrypt.hash(config.adminPassword, 12);
    const now = new Date().toISOString();
    runSql(
      'INSERT INTO users (id, email, password_hash, name, timezone, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [id, config.adminEmail.toLowerCase(), hash, config.adminName, 'Asia/Phnom_Penh', now]
    );
    logActivity(id, 'info', 'SYSTEM_INIT', 'Initialized KEVIN OFFICIAL – SOCIAL MEDIA SCHEDULER PRO database.');
  }
}

export function queryAll<T = Record<string, unknown>>(sql: string, params: unknown[] = []): T[] {
  if (!dbInstance) throw new Error('Database not initialized');
  const stmt = dbInstance.prepare(sql);
  stmt.bind(params as any[]);
  const rows: T[] = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject() as T);
  }
  stmt.free();
  return rows;
}

export function queryOne<T = Record<string, unknown>>(sql: string, params: unknown[] = []): T | null {
  const rows = queryAll<T>(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

export function runSql(sql: string, params: unknown[] = []): void {
  if (!dbInstance) throw new Error('Database not initialized');
  dbInstance.run(sql, params as any[]);
  persistDb();
}

export function logActivity(userId: string, level: 'info' | 'success' | 'warning' | 'error', action: string, details: string): void {
  try {
    runSql(
      'INSERT INTO activity_logs (id, user_id, level, action, details, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [uuidv4(), userId, level, action, details, new Date().toISOString()]
    );
  } catch (err) {
    console.error('[ActivityLog Error]', err);
  }
}
