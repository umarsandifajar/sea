import { desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  accounts,
  appSettings,
  filesIndex,
  providerConfigs,
  transferJobs,
} from "@/lib/db/schema";
import { decryptSecret, maskSecret } from "@/lib/crypto";
import { Language } from "@/lib/i18n";
import { getVaultState, VaultMode } from "@/lib/vault-auth";
import {
  CloudAccount,
  CloudProvider,
  FileCategory,
  ProviderConfigSummary,
  StorageItem,
  TransferJob,
  TransferMode,
  TransferStatus,
} from "@/types/storage";

export interface BootstrapPayload {
  language: Language;
  vaultMode: VaultMode;
  ownerName: string;
  githubRepo: string;
  accounts: CloudAccount[];
  items: StorageItem[];
  transfers: TransferJob[];
  providerConfigs: ProviderConfigSummary[];
}

export function getBootstrapData(): BootstrapPayload {
  const db = getDb();

  const langRow = db
    .select()
    .from(appSettings)
    .where(eq(appSettings.key, "language"))
    .get();
  const repoRow = db
    .select()
    .from(appSettings)
    .where(eq(appSettings.key, "github_repo"))
    .get();
  const language: Language = langRow?.value === "id" ? "id" : "en";
  const githubRepo =
    repoRow?.value ?? process.env.SEA_GITHUB_REPO ?? "umarsandifajar/sea";
  const { vaultMode, ownerName } = getVaultState();

  const accountRows = db.select().from(accounts).all();
  const fileRows = db.select().from(filesIndex).all();
  const transferRows = db
    .select()
    .from(transferJobs)
    .orderBy(desc(transferJobs.createdAt))
    .all();
  const configRows = db.select().from(providerConfigs).all();

  const mappedAccounts: CloudAccount[] = accountRows.map((a) => ({
    id: a.id,
    provider: a.provider as CloudProvider,
    label: a.label,
    email: a.email,
    usedBytes: a.usedBytes,
    totalBytes: a.totalBytes,
    status: a.status as CloudAccount["status"],
    lastSyncedAt: a.lastSyncedAt,
    accentColor: a.accentColor,
    isSample: a.isSample,
  }));

  const mappedItems: StorageItem[] = fileRows.map((f) => ({
    id: f.id,
    accountId: f.accountId,
    provider: f.provider as CloudProvider,
    name: f.name,
    path: f.path,
    parentId: f.parentId,
    isFolder: f.isFolder,
    mimeType: f.mimeType,
    extension: f.extension,
    category: f.category as FileCategory,
    sizeBytes: f.sizeBytes,
    modifiedAt: f.modifiedAt,
  }));

  const mappedTransfers: TransferJob[] = transferRows.map((t) => ({
    id: t.id,
    mode: t.mode as TransferMode,
    itemIds: JSON.parse(t.itemIdsJson) as string[],
    fileName: t.fileName,
    itemCount: t.itemCount,
    sourceAccountId: t.sourceAccountId,
    targetAccountId: t.targetAccountId,
    targetPath: t.targetPath,
    totalBytes: t.totalBytes,
    transferredBytes: t.transferredBytes,
    status: t.status as TransferStatus,
    createdAt: t.createdAt,
  }));

  const mappedConfigs: ProviderConfigSummary[] = configRows.map((c) => {
    let maskedSecret = "";
    try {
      maskedSecret = maskSecret(decryptSecret(c.encryptedClientSecret));
    } catch {
      maskedSecret = "••••••••";
    }
    return {
      provider: c.provider as CloudProvider,
      clientId: c.clientId,
      maskedSecret,
      configured: Boolean(c.clientId),
      updatedAt: c.updatedAt,
    };
  });

  return {
    language,
    vaultMode,
    ownerName,
    githubRepo,
    accounts: mappedAccounts,
    items: mappedItems,
    transfers: mappedTransfers,
    providerConfigs: mappedConfigs,
  };
}
