import fs from "fs";
import path from "path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { eq } from "drizzle-orm";
import * as schema from "./schema";
import { INITIAL_ACCOUNTS, INITIAL_ITEMS, INITIAL_TRANSFERS } from "@/data/mock-sea";

const DATA_DIR = process.env.SEA_DATA_DIR?.trim() || path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "sea.db");

type SeaDb = ReturnType<typeof drizzle<typeof schema>>;

const globalForDb = globalThis as unknown as {
  __seaSqlite?: Database.Database;
  __seaDb?: SeaDb;
  __seaInitialized?: boolean;
};

function createTables(sqlite: Database.Database) {
  sqlite.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      provider TEXT NOT NULL,
      label TEXT NOT NULL,
      email TEXT NOT NULL,
      encrypted_tokens TEXT,
      used_bytes INTEGER NOT NULL DEFAULT 0,
      total_bytes INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'connected',
      last_synced_at TEXT NOT NULL,
      accent_color TEXT NOT NULL,
      is_sample INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS files_index (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      provider TEXT NOT NULL,
      remote_id TEXT NOT NULL,
      name TEXT NOT NULL,
      path TEXT NOT NULL,
      parent_id TEXT,
      is_folder INTEGER NOT NULL DEFAULT 0,
      mime_type TEXT NOT NULL,
      extension TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL,
      size_bytes INTEGER NOT NULL DEFAULT 0,
      modified_at TEXT NOT NULL,
      web_view_url TEXT
    );

    CREATE TABLE IF NOT EXISTS transfer_jobs (
      id TEXT PRIMARY KEY,
      mode TEXT NOT NULL,
      item_ids_json TEXT NOT NULL,
      file_name TEXT NOT NULL,
      item_count INTEGER NOT NULL DEFAULT 1,
      source_account_id TEXT NOT NULL,
      target_account_id TEXT NOT NULL,
      target_path TEXT NOT NULL,
      total_bytes INTEGER NOT NULL DEFAULT 0,
      transferred_bytes INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'queued',
      error_message TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS provider_configs (
      provider TEXT PRIMARY KEY,
      client_id TEXT NOT NULL,
      encrypted_client_secret TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
}

export function seedSampleOcean(db: SeaDb) {
  const now = new Date().toISOString();

  for (const acc of INITIAL_ACCOUNTS) {
    db.insert(schema.accounts)
      .values({
        id: acc.id,
        provider: acc.provider,
        label: acc.label,
        email: acc.email,
        encryptedTokens: null,
        usedBytes: Math.round(acc.usedBytes),
        totalBytes: Math.round(acc.totalBytes),
        status: acc.status,
        lastSyncedAt: now,
        accentColor: acc.accentColor,
        isSample: true,
        createdAt: now,
      })
      .onConflictDoNothing()
      .run();
  }

  for (const item of INITIAL_ITEMS) {
    db.insert(schema.filesIndex)
      .values({
        id: item.id,
        accountId: item.accountId,
        provider: item.provider,
        remoteId: item.id,
        name: item.name,
        path: item.path,
        parentId: item.parentId,
        isFolder: item.isFolder,
        mimeType: item.mimeType,
        extension: item.extension,
        category: item.category,
        sizeBytes: Math.round(item.sizeBytes),
        modifiedAt: item.modifiedAt,
        webViewUrl: null,
      })
      .onConflictDoNothing()
      .run();
  }

  for (const tr of INITIAL_TRANSFERS) {
    db.insert(schema.transferJobs)
      .values({
        id: tr.id,
        mode: tr.mode,
        itemIdsJson: JSON.stringify(tr.itemIds),
        fileName: tr.fileName,
        itemCount: tr.itemCount,
        sourceAccountId: tr.sourceAccountId,
        targetAccountId: tr.targetAccountId,
        targetPath: tr.targetPath,
        totalBytes: Math.round(tr.totalBytes),
        transferredBytes: Math.round(tr.transferredBytes),
        status: tr.status,
        errorMessage: null,
        createdAt: now,
      })
      .onConflictDoNothing()
      .run();
  }
}

export function getDb(): SeaDb {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (!globalForDb.__seaSqlite) {
    globalForDb.__seaSqlite = new Database(DB_PATH);
  }

  if (!globalForDb.__seaDb) {
    globalForDb.__seaDb = drizzle(globalForDb.__seaSqlite, { schema });
  }

  if (!globalForDb.__seaInitialized) {
    createTables(globalForDb.__seaSqlite);

    const db = globalForDb.__seaDb;
    const initialized = db
      .select()
      .from(schema.appSettings)
      .where(eq(schema.appSettings.key, "initialized"))
      .get();

    if (!initialized) {
      db.insert(schema.appSettings)
        .values({ key: "language", value: "en" })
        .onConflictDoNothing()
        .run();
      db.insert(schema.appSettings)
        .values({ key: "vault_mode", value: "unconfigured" })
        .onConflictDoNothing()
        .run();
      db.insert(schema.appSettings)
        .values({ key: "initialized", value: "1" })
        .onConflictDoNothing()
        .run();
    }

    globalForDb.__seaInitialized = true;
  }

  return globalForDb.__seaDb;
}
