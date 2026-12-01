import { eq, inArray } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { accounts, filesIndex, transferJobs } from "@/lib/db/schema";
import { getValidAccountTokens } from "@/lib/oauth";
import { getProviderAdapter } from "@/lib/providers";
import { CloudProvider } from "@/types/storage";

export async function syncAccountToDb(accountId: string): Promise<void> {
  const db = getDb();
  const acc = db.select().from(accounts).where(eq(accounts.id, accountId)).get();
  if (!acc) return;

  const now = new Date().toISOString();

  // Sample / offline account without real OAuth tokens
  if (!acc.encryptedTokens) {
    db.update(accounts)
      .set({ lastSyncedAt: now })
      .where(eq(accounts.id, accountId))
      .run();
    return;
  }

  try {
    const auth = await getValidAccountTokens(accountId);
    if (!auth) return;

    const adapter = getProviderAdapter(auth.provider);
    const [quota, remoteFiles] = await Promise.all([
      adapter.getQuota(auth.tokens),
      adapter.listAllFiles(auth.tokens),
    ]);

    const idMap = new Map<string, string>();
    for (const f of remoteFiles) {
      idMap.set(f.remoteId, `${accountId}:${f.remoteId}`);
    }

    db.delete(filesIndex).where(eq(filesIndex.accountId, accountId)).run();

    for (const f of remoteFiles) {
      const localId = idMap.get(f.remoteId)!;
      const localParentId =
        f.parentRemoteId && idMap.has(f.parentRemoteId)
          ? idMap.get(f.parentRemoteId)!
          : null;

      db.insert(filesIndex)
        .values({
          id: localId,
          accountId,
          provider: auth.provider,
          remoteId: f.remoteId,
          name: f.name,
          path: f.path,
          parentId: localParentId,
          isFolder: f.isFolder,
          mimeType: f.mimeType,
          extension: f.extension,
          category: f.category,
          sizeBytes: f.sizeBytes,
          modifiedAt: f.modifiedAt,
          webViewUrl: f.webViewUrl ?? null,
        })
        .run();
    }

    db.update(accounts)
      .set({
        usedBytes: Math.round(quota.usedBytes),
        totalBytes: Math.round(quota.totalBytes),
        lastSyncedAt: now,
        status: "connected",
      })
      .where(eq(accounts.id, accountId))
      .run();
  } catch (err) {
    db.update(accounts)
      .set({ status: "needs_auth" })
      .where(eq(accounts.id, accountId))
      .run();
    throw err;
  }
}

export async function runLiveCrossCloudTransfer(jobId: string): Promise<void> {
  const db = getDb();
  const job = db
    .select()
    .from(transferJobs)
    .where(eq(transferJobs.id, jobId))
    .get();
  if (!job) return;

  const itemIds = JSON.parse(job.itemIdsJson) as string[];
  const sourceItems = db
    .select()
    .from(filesIndex)
    .where(inArray(filesIndex.id, itemIds))
    .all();

  const srcAuth = await getValidAccountTokens(job.sourceAccountId);
  const dstAuth = await getValidAccountTokens(job.targetAccountId);
  if (!srcAuth || !dstAuth) {
    throw new Error("Both source and target accounts must have live OAuth tokens");
  }

  const srcAdapter = getProviderAdapter(srcAuth.provider as CloudProvider);
  const dstAdapter = getProviderAdapter(dstAuth.provider as CloudProvider);

  db.update(transferJobs)
    .set({ status: "transferring", transferredBytes: 0 })
    .where(eq(transferJobs.id, jobId))
    .run();

  let cumulativeTransferred = 0;

  try {
    for (const item of sourceItems) {
      const downloadStream = await srcAdapter.openDownloadStream(
        srcAuth.tokens,
        item.remoteId
      );

      let lastFileBytes = 0;
      await dstAdapter.uploadFromStream(
        dstAuth.tokens,
        job.targetPath,
        {
          name: item.name,
          mimeType: item.mimeType,
          sizeBytes: item.sizeBytes,
        },
        downloadStream,
        (uploadedForFile) => {
          lastFileBytes = uploadedForFile;
          db.update(transferJobs)
            .set({ transferredBytes: cumulativeTransferred + uploadedForFile })
            .where(eq(transferJobs.id, jobId))
            .run();
        }
      );

      cumulativeTransferred += Math.max(lastFileBytes, item.sizeBytes);

      if (job.mode === "move") {
        await srcAdapter.deleteItem(srcAuth.tokens, item.remoteId);
      }
    }

    db.update(transferJobs)
      .set({ status: "completed", transferredBytes: job.totalBytes })
      .where(eq(transferJobs.id, jobId))
      .run();

    await Promise.all([
      syncAccountToDb(job.targetAccountId),
      job.sourceAccountId !== job.targetAccountId
        ? syncAccountToDb(job.sourceAccountId)
        : Promise.resolve(),
    ]);
  } catch (err) {
    db.update(transferJobs)
      .set({
        status: "failed",
        errorMessage: err instanceof Error ? err.message : "Transfer failed",
      })
      .where(eq(transferJobs.id, jobId))
      .run();
  }
}
