import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { accounts, filesIndex } from "@/lib/db/schema";
import { categorizeFile, extractExtension } from "@/lib/categorizer";
import { getValidAccountTokens } from "@/lib/oauth";
import { getProviderAdapter } from "@/lib/providers";

export async function POST(req: Request) {
  const formData = await req.formData();
  const accountId = formData.get("accountId")?.toString() ?? "";
  const parentId = formData.get("parentId")?.toString() || null;
  const uploadedFiles = formData
    .getAll("files")
    .filter((entry): entry is File => entry instanceof File);

  if (!accountId || uploadedFiles.length === 0) {
    return NextResponse.json(
      { error: "accountId and at least one file are required" },
      { status: 400 }
    );
  }

  const db = getDb();
  const acc = db.select().from(accounts).where(eq(accounts.id, accountId)).get();
  if (!acc) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  const parent = parentId
    ? db.select().from(filesIndex).where(eq(filesIndex.id, parentId)).get()
    : null;
  const targetFolderPath = parent ? parent.path : "/";

  const createdItems = [];
  let addedBytes = 0;

  const auth = acc.encryptedTokens ? await getValidAccountTokens(acc.id) : null;
  const adapter = auth ? getProviderAdapter(auth.provider) : null;

  for (const file of uploadedFiles) {
    const mimeType = file.type || "application/octet-stream";
    if (adapter && auth) {
      const remote = await adapter.uploadFromStream(
        auth.tokens,
        targetFolderPath,
        {
          name: file.name,
          mimeType,
          sizeBytes: file.size,
          parentRemoteId: parent?.remoteId ?? null,
        },
        file.stream()
      );

      const id = `${acc.id}:${remote.remoteId}`;
      const record = {
        id,
        accountId: acc.id,
        provider: acc.provider,
        remoteId: remote.remoteId,
        name: remote.name,
        path: parent ? `${parent.path}/${remote.name}` : remote.path,
        parentId,
        isFolder: false,
        mimeType: remote.mimeType,
        extension: remote.extension,
        category: remote.category,
        sizeBytes: remote.sizeBytes,
        modifiedAt: remote.modifiedAt,
        webViewUrl: remote.webViewUrl ?? null,
      };
      db.insert(filesIndex).values(record).onConflictDoNothing().run();
      createdItems.push(record);
      addedBytes += remote.sizeBytes;
    } else {
      const id = `up-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const record = {
        id,
        accountId: acc.id,
        provider: acc.provider,
        remoteId: id,
        name: file.name,
        path: `${targetFolderPath === "/" ? "" : targetFolderPath}/${file.name}`,
        parentId,
        isFolder: false,
        mimeType,
        extension: extractExtension(file.name),
        category: categorizeFile(file.name, mimeType),
        sizeBytes: file.size,
        modifiedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
        webViewUrl: null,
      };
      db.insert(filesIndex).values(record).run();
      createdItems.push(record);
      addedBytes += file.size;
    }
  }

  db.update(accounts)
    .set({ usedBytes: acc.usedBytes + addedBytes })
    .where(eq(accounts.id, acc.id))
    .run();

  return NextResponse.json({ items: createdItems }, { status: 201 });
}
