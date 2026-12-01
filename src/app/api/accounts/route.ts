import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { accounts } from "@/lib/db/schema";
import { syncAccountToDb } from "@/lib/sync";
import { CloudProvider, PROVIDER_META } from "@/types/storage";

const GB = 1024 * 1024 * 1024;

export async function POST(req: Request) {
  const body = (await req.json()) as {
    provider?: CloudProvider;
    label?: string;
    email?: string;
  };

  if (!body.provider || !["gdrive", "onedrive", "dropbox"].includes(body.provider)) {
    return NextResponse.json({ error: "Invalid provider" }, { status: 400 });
  }

  const defaultTotalMap: Record<CloudProvider, number> = {
    gdrive: 15 * GB,
    onedrive: 5 * GB,
    dropbox: 2 * GB,
  };

  const db = getDb();
  const now = new Date().toISOString();
  const meta = PROVIDER_META[body.provider];

  const newAccount = {
    id: `acc-${body.provider}-${Date.now()}`,
    provider: body.provider,
    label: body.label?.trim() || `${meta.shortName} Harbor`,
    email: body.email?.trim() || `user@${body.provider}.local`,
    encryptedTokens: null,
    usedBytes: 0,
    totalBytes: defaultTotalMap[body.provider],
    status: "connected",
    lastSyncedAt: now,
    accentColor: meta.color,
    isSample: true,
    createdAt: now,
  };

  db.insert(accounts).values(newAccount).run();
  return NextResponse.json({ account: newAccount }, { status: 201 });
}

export async function PATCH(req: Request) {
  const body = (await req.json()) as {
    accountId?: string;
    label?: string;
  };
  const db = getDb();

  if (body.accountId && typeof body.label === "string") {
    const cleanLabel = body.label.trim();
    if (!cleanLabel) {
      return NextResponse.json({ error: "Label cannot be empty" }, { status: 400 });
    }
    db.update(accounts)
      .set({ label: cleanLabel })
      .where(eq(accounts.id, body.accountId))
      .run();
    return NextResponse.json({ accountId: body.accountId, label: cleanLabel });
  }

  if (body.accountId) {
    await syncAccountToDb(body.accountId);
  } else {
    const all = db.select().from(accounts).all();
    await Promise.allSettled(all.map((a) => syncAccountToDb(a.id)));
  }

  return NextResponse.json({ syncedAt: new Date().toISOString() });
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Account id required" }, { status: 400 });
  }
  const db = getDb();
  db.delete(accounts).where(eq(accounts.id, id)).run();
  return NextResponse.json({ deleted: id });
}
