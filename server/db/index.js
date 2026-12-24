import { createClient } from "@libsql/client";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// With TURSO_DATABASE_URL set, connects to your free Turso cloud database.
// Without it, falls back to a local file so development works with no setup.
const db = createClient(
  process.env.TURSO_DATABASE_URL
    ? { url: process.env.TURSO_DATABASE_URL, authToken: process.env.TURSO_AUTH_TOKEN }
    : { url: `file:${path.join(__dirname, "ledger.db")}` }
);

await db.executeMultiple(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS workspaces (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    invite_code TEXT UNIQUE NOT NULL,
    created_by TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS memberships (
    id TEXT PRIMARY KEY,
    workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    ownership_pct REAL,
    color_index INTEGER NOT NULL DEFAULT 0,
    joined_at TEXT NOT NULL,
    UNIQUE(workspace_id, user_id)
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY,
    workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK(type IN ('contribution','withdrawal','expense','payment')),
    member_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    category TEXT,
    amount REAL NOT NULL,
    date TEXT NOT NULL,
    note TEXT,
    receipt_url TEXT,
    receipt_public_id TEXT,
    receipt_resource_type TEXT NOT NULL DEFAULT 'image',
    client_name TEXT,
    invoice_number TEXT,
    recurring INTEGER NOT NULL DEFAULT 0,
    created_by TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_tx_workspace ON transactions(workspace_id);
  CREATE INDEX IF NOT EXISTS idx_members_workspace ON memberships(workspace_id);
`);

// Older DBs created before 'payment' and the client/invoice/resource-type columns existed: bring them up to date.
await db.execute(`ALTER TABLE transactions ADD COLUMN client_name TEXT`).catch(() => {});
await db.execute(`ALTER TABLE transactions ADD COLUMN invoice_number TEXT`).catch(() => {});
await db.execute(`ALTER TABLE transactions ADD COLUMN receipt_resource_type TEXT NOT NULL DEFAULT 'image'`).catch(() => {});

// Older DBs also have a CHECK(type IN (...)) that doesn't allow 'payment' yet, and SQLite can't
// alter a CHECK constraint in place — rebuild the table if that's still the case.
const tableDef = await db.execute(`SELECT sql FROM sqlite_master WHERE type='table' AND name='transactions'`);
if (tableDef.rows[0] && !String(tableDef.rows[0].sql).includes("'payment'")) {
  await db.executeMultiple(`
    ALTER TABLE transactions RENAME TO transactions_old;

    CREATE TABLE transactions (
      id TEXT PRIMARY KEY,
      workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
      type TEXT NOT NULL CHECK(type IN ('contribution','withdrawal','expense','payment')),
      member_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      category TEXT,
      amount REAL NOT NULL,
      date TEXT NOT NULL,
      note TEXT,
      receipt_url TEXT,
      receipt_public_id TEXT,
      receipt_resource_type TEXT NOT NULL DEFAULT 'image',
      client_name TEXT,
      invoice_number TEXT,
      recurring INTEGER NOT NULL DEFAULT 0,
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    INSERT INTO transactions
      (id, workspace_id, type, member_user_id, category, amount, date, note, receipt_url, receipt_public_id, receipt_resource_type, client_name, invoice_number, recurring, created_by, created_at)
    SELECT
      id, workspace_id, type, member_user_id, category, amount, date, note, receipt_url, receipt_public_id, receipt_resource_type, client_name, invoice_number, recurring, created_by, created_at
    FROM transactions_old;

    DROP TABLE transactions_old;

    CREATE INDEX IF NOT EXISTS idx_tx_workspace ON transactions(workspace_id);
  `);
}

// Thin helpers so routes read like the old synchronous better-sqlite3 calls, just awaited.
export async function get(sql, args = []) {
  const res = await db.execute({ sql, args });
  return res.rows[0] || null;
}
export async function all(sql, args = []) {
  const res = await db.execute({ sql, args });
  return res.rows;
}
export async function run(sql, args = []) {
  return db.execute({ sql, args });
}
export async function tx(statements) {
  return db.batch(statements, "write");
}

export default db;
