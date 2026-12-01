import { NextResponse } from "next/server";
import { eq, inArray } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { accounts, filesIndex, transferJobs } from "@/lib/db/schema";
import { runLiveCrossCloudTransfer } from "@/lib/sync";
import { TransferMode } from "@/types/storage";

export async function POST(req: Request) {
  const body = (await req.json()) as {
    mode?: TransferMode;
    itemIds?: string[];
    targetAccountId?: string;
    targetPath?: string;
  };

  const itemIds = body.itemIds ?? [];
  const mode: TransferMode = body.mode === "copy" ? "copy" : "move";
  if (itemIds.length === 0 || !body.targetAccountId) {
    return NextResponse.json(
      { error: "itemIds and targetAccountId are required" },
      { status: 400 }
    );
  }

  const db = getDb();
  const sourceItems = db
    .select()
    .from(filesIndex)
    .where(inArray(filesIndex.id, itemIds))
    .all()
    .filter((i) => !i.isFolder);

  const targetAcc = db
    .select()
    .from(accounts)
    .where(eq(accounts.id, body.targetAccountId))
    .get();

  if (sourceItems.length === 0 || !targetAcc) {
    return NextResponse.json(
      { error: "Source files or destination account not found" },
      { status: 404 }
    );
  }

  const srcAcc = db
    .select()
    .from(accounts)
    .where(eq(accounts.id, sourceItems[0].accountId))
    .get();

  const totalBytes = sourceItems.reduce((sum, i) => sum + i.sizeBytes, 0);
  const label =
    sourceItems.length === 1
      ? sourceItems[0].name
      : `${sourceItems[0].name} (+${sourceItems.length - 1})`;

  const now = new Date().toISOString();
  const targetPath = (body.targetPath?.trim() || "/SEA Imports").replace(/\/$/, "");

  const jobId = `tr-${Date.now()}`;
  const job = {
    id: jobId,
    mode,
    itemIdsJson: JSON.stringify(sourceItems.map((i) => i.id)),
    fileName: label,
    itemCount: sourceItems.length,
    sourceAccountId: sourceItems[0].accountId,
    targetAccountId: targetAcc.id,
    targetPath: targetPath || "/",
    totalBytes: Math.max(totalBytes, 1024 * 1024),
    transferredBytes: 0,
    status: "queued",
    errorMessage: null,
    createdAt: now,
  };

  db.insert(transferJobs).values(job).run();

  const isLiveTransfer = Boolean(srcAcc?.encryptedTokens && targetAcc.encryptedTokens);
  if (isLiveTransfer) {
    void runLiveCrossCloudTransfer(jobId);
  }

  return NextResponse.json(
    {
      isLiveTransfer,
      job: {
        id: job.id,
        mode: job.mode,
        itemIds: sourceItems.map((i) => i.id),
        fileName: job.fileName,
        itemCount: job.itemCount,
        sourceAccountId: job.sourceAccountId,
        targetAccountId: job.targetAccountId,
        targetPath: job.targetPath,
        totalBytes: job.totalBytes,
        transferredBytes: job.transferredBytes,
        status: job.status,
        createdAt: job.createdAt,
      },
    },
    { status: 201 }
  );
}

export async function PATCH(req: Request) {
  const body = (await req.json()) as { jobId?: string; action?: "complete" };
  if (!body.jobId || body.action !== "complete") {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const db = getDb();
  const job = db
    .select()
    .from(transferJobs)
    .where(eq(transferJobs.id, body.jobId))
    .get();
  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  if (job.status === "completed") {
    return NextResponse.json({ alreadyCompleted: true });
  }

  const itemIds = JSON.parse(job.itemIdsJson) as string[];
  const sourceItems = db
    .select()
    .from(filesIndex)
    .where(inArray(filesIndex.id, itemIds))
    .all();

  const targetAcc = db
    .select()
    .from(accounts)
    .where(eq(accounts.id, job.targetAccountId))
    .get();

  if (targetAcc) {
    const cleanTargetPath = job.targetPath.replace(/\/$/, "");
    const modifiedAt = new Date().toISOString().slice(0, 16).replace("T", " ");

    for (const item of sourceItems) {
      const nextPath = `${cleanTargetPath}/${item.name}`;
      if (job.mode === "move") {
        db.update(filesIndex)
          .set({
            accountId: targetAcc.id,
            provider: targetAcc.provider,
            parentId: null,
            path: nextPath,
            modifiedAt,
          })
          .where(eq(filesIndex.id, item.id))
          .run();
      } else {
        const copyId = `${item.id}-copy-${Date.now().toString(36)}`;
        db.insert(filesIndex)
          .values({
            ...item,
            id: copyId,
            remoteId: copyId,
            accountId: targetAcc.id,
            provider: targetAcc.provider,
            parentId: null,
            path: nextPath,
            modifiedAt,
          })
          .run();
      }
    }

    const movedBytes = sourceItems.reduce((sum, i) => sum + i.sizeBytes, 0);
    if (job.targetAccountId !== job.sourceAccountId) {
      db.update(accounts)
        .set({ usedBytes: targetAcc.usedBytes + movedBytes })
        .where(eq(accounts.id, targetAcc.id))
        .run();

      if (job.mode === "move") {
        const srcAcc = db
          .select()
          .from(accounts)
          .where(eq(accounts.id, job.sourceAccountId))
          .get();
        if (srcAcc) {
          db.update(accounts)
            .set({ usedBytes: Math.max(0, srcAcc.usedBytes - movedBytes) })
            .where(eq(accounts.id, srcAcc.id))
            .run();
        }
      }
    }
  }

  db.update(transferJobs)
    .set({
      transferredBytes: job.totalBytes,
      status: "completed",
    })
    .where(eq(transferJobs.id, job.id))
    .run();

  return NextResponse.json({ completed: job.id });
}

export async function DELETE() {
  const db = getDb();
  db.delete(transferJobs)
    .where(eq(transferJobs.status, "completed"))
    .run();
  return NextResponse.json({ cleared: true });
}
