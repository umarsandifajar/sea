import { NextResponse } from "next/server";
import { eq, inArray } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { accounts, filesIndex } from "@/lib/db/schema";
import { getValidAccountTokens } from "@/lib/oauth";
import { getProviderAdapter } from "@/lib/providers";

export async function POST(req: Request) {
  const body = (await req.json()) as {
    accountId?: string;
    name?: string;
    parentId?: string | null;
  };

  if (!body.accountId || !body.name?.trim()) {
    return NextResponse.json(
      { error: "accountId and folder name are required" },
      { status: 400 }
    );
  }

  const db = getDb();
  const acc = db
    .select()
    .from(accounts)
    .where(eq(accounts.id, body.accountId))
    .get();
  if (!acc) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  const parent = body.parentId
    ? db
        .select()
        .from(filesIndex)
        .where(eq(filesIndex.id, body.parentId))
        .get()
    : null;

  const cleanName = body.name.trim();
  let remoteId = `fld-${Date.now()}`;
  let remotePath = `${parent ? parent.path : ""}/${cleanName}`;

  if (acc.encryptedTokens) {
    const auth = await getValidAccountTokens(acc.id);
    if (auth) {
      const adapter = getProviderAdapter(auth.provider);
      const created = await adapter.createFolder(
        auth.tokens,
        parent?.remoteId ?? null,
        cleanName
      );
      remoteId = created.remoteId;
      remotePath = parent ? `${parent.path}/${created.name}` : created.path;
    }
  }

  const id = acc.encryptedTokens ? `${acc.id}:${remoteId}` : remoteId;
  const folder = {
    id,
    accountId: acc.id,
    provider: acc.provider,
    remoteId,
    name: cleanName,
    path: remotePath,
    parentId: body.parentId ?? null,
    isFolder: true,
    mimeType: "application/vnd.sea.folder",
    extension: "",
    category: "other",
    sizeBytes: 0,
    modifiedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
    webViewUrl: null,
  };

  db.insert(filesIndex).values(folder).run();
  return NextResponse.json({ item: folder }, { status: 201 });
}

export async function PATCH(req: Request) {
  const body = (await req.json()) as { itemId?: string; newName?: string };
  if (!body.itemId || !body.newName?.trim()) {
    return NextResponse.json(
      { error: "itemId and newName are required" },
      { status: 400 }
    );
  }

  const db = getDb();
  const item = db
    .select()
    .from(filesIndex)
    .where(eq(filesIndex.id, body.itemId))
    .get();
  if (!item) {
    return NextResponse.json({ error: "Item not found" }, { status: 404 });
  }

  const cleanName = body.newName.trim();
  const auth = await getValidAccountTokens(item.accountId);
  if (auth) {
    const adapter = getProviderAdapter(auth.provider);
    await adapter.renameItem(auth.tokens, item.remoteId, cleanName);
  }

  const parts = item.path.split("/");
  parts[parts.length - 1] = cleanName;
  const newPath = parts.join("/");
  const modifiedAt = new Date().toISOString().slice(0, 16).replace("T", " ");

  db.update(filesIndex)
    .set({ name: cleanName, path: newPath, modifiedAt })
    .where(eq(filesIndex.id, body.itemId))
    .run();

  return NextResponse.json({
    item: { ...item, name: cleanName, path: newPath, modifiedAt },
  });
}

export async function DELETE(req: Request) {
  const body = (await req.json()) as { itemIds?: string[] };
  const ids = body.itemIds ?? [];
  if (ids.length === 0) {
    return NextResponse.json({ error: "itemIds required" }, { status: 400 });
  }

  const db = getDb();
  const toDelete = db
    .select()
    .from(filesIndex)
    .where(inArray(filesIndex.id, ids))
    .all();

  if (toDelete.length > 0) {
    for (const item of toDelete) {
      const auth = await getValidAccountTokens(item.accountId);
      if (auth) {
        const adapter = getProviderAdapter(auth.provider);
        await adapter.deleteItem(auth.tokens, item.remoteId);
      }
    }

    db.delete(filesIndex).where(inArray(filesIndex.id, ids)).run();

    const freedByAccount = new Map<string, number>();
    for (const item of toDelete) {
      if (!item.isFolder) {
        freedByAccount.set(
          item.accountId,
          (freedByAccount.get(item.accountId) ?? 0) + item.sizeBytes
        );
      }
    }

    for (const [accId, freed] of freedByAccount.entries()) {
      const acc = db.select().from(accounts).where(eq(accounts.id, accId)).get();
      if (acc) {
        db.update(accounts)
          .set({ usedBytes: Math.max(0, acc.usedBytes - freed) })
          .where(eq(accounts.id, accId))
          .run();
      }
    }
  }

  return NextResponse.json({ deletedIds: ids });
}
