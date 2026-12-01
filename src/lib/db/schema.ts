import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const accounts = sqliteTable("accounts", {
  id: text("id").primaryKey(),
  provider: text("provider").notNull(), // 'gdrive' | 'onedrive' | 'dropbox'
  label: text("label").notNull(),
  email: text("email").notNull(),
  encryptedTokens: text("encrypted_tokens"),
  usedBytes: integer("used_bytes").notNull().default(0),
  totalBytes: integer("total_bytes").notNull().default(0),
  status: text("status").notNull().default("connected"),
  lastSyncedAt: text("last_synced_at").notNull(),
  accentColor: text("accent_color").notNull(),
  isSample: integer("is_sample", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull(),
});

export const filesIndex = sqliteTable("files_index", {
  id: text("id").primaryKey(),
  accountId: text("account_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" }),
  provider: text("provider").notNull(),
  remoteId: text("remote_id").notNull(),
  name: text("name").notNull(),
  path: text("path").notNull(),
  parentId: text("parent_id"),
  isFolder: integer("is_folder", { mode: "boolean" }).notNull().default(false),
  mimeType: text("mime_type").notNull(),
  extension: text("extension").notNull().default(""),
  category: text("category").notNull(), // 'video' | 'photo' | 'doc' | 'app' | 'other'
  sizeBytes: integer("size_bytes").notNull().default(0),
  modifiedAt: text("modified_at").notNull(),
  webViewUrl: text("web_view_url"),
});

export const transferJobs = sqliteTable("transfer_jobs", {
  id: text("id").primaryKey(),
  mode: text("mode").notNull(), // 'copy' | 'move'
  itemIdsJson: text("item_ids_json").notNull(),
  fileName: text("file_name").notNull(),
  itemCount: integer("item_count").notNull().default(1),
  sourceAccountId: text("source_account_id").notNull(),
  targetAccountId: text("target_account_id").notNull(),
  targetPath: text("target_path").notNull(),
  totalBytes: integer("total_bytes").notNull().default(0),
  transferredBytes: integer("transferred_bytes").notNull().default(0),
  status: text("status").notNull().default("queued"),
  errorMessage: text("error_message"),
  createdAt: text("created_at").notNull(),
});

export const providerConfigs = sqliteTable("provider_configs", {
  provider: text("provider").primaryKey(), // 'gdrive' | 'onedrive' | 'dropbox'
  clientId: text("client_id").notNull(),
  encryptedClientSecret: text("encrypted_client_secret").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const appSettings = sqliteTable("app_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});
