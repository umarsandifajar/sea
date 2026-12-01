import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { appSettings, providerConfigs } from "@/lib/db/schema";
import { encryptSecret, maskSecret } from "@/lib/crypto";
import { CloudProvider } from "@/types/storage";

export async function PATCH(req: Request) {
  const body = (await req.json()) as { language?: string; githubRepo?: string };
  const db = getDb();

  if (body.language !== undefined) {
    if (body.language !== "en" && body.language !== "id") {
      return NextResponse.json({ error: "Invalid language" }, { status: 400 });
    }
    db.insert(appSettings)
      .values({ key: "language", value: body.language })
      .onConflictDoUpdate({
        target: appSettings.key,
        set: { value: body.language },
      })
      .run();
  }

  if (typeof body.githubRepo === "string") {
    const cleanRepo = body.githubRepo
      .trim()
      .replace(/^https?:\/\/github\.com\//i, "")
      .replace(/\.git$/i, "")
      .replace(/^\/+|\/+$/g, "");
    db.insert(appSettings)
      .values({ key: "github_repo", value: cleanRepo })
      .onConflictDoUpdate({
        target: appSettings.key,
        set: { value: cleanRepo },
      })
      .run();
  }

  return NextResponse.json({ ok: true, language: body.language, githubRepo: body.githubRepo });
}

export async function POST(req: Request) {
  const body = (await req.json()) as {
    provider?: CloudProvider;
    clientId?: string;
    clientSecret?: string;
  };

  if (!body.provider || !["gdrive", "onedrive", "dropbox"].includes(body.provider)) {
    return NextResponse.json({ error: "Invalid provider" }, { status: 400 });
  }

  const clientId = body.clientId?.trim() ?? "";
  const clientSecret = body.clientSecret?.trim() ?? "";
  if (!clientId || !clientSecret) {
    return NextResponse.json(
      { error: "Client ID and Client Secret are required" },
      { status: 400 }
    );
  }

  const db = getDb();
  const now = new Date().toISOString();
  const encryptedClientSecret = encryptSecret(clientSecret);

  const existing = db
    .select()
    .from(providerConfigs)
    .where(eq(providerConfigs.provider, body.provider))
    .get();

  if (existing) {
    db.update(providerConfigs)
      .set({ clientId, encryptedClientSecret, updatedAt: now })
      .where(eq(providerConfigs.provider, body.provider))
      .run();
  } else {
    db.insert(providerConfigs)
      .values({
        provider: body.provider,
        clientId,
        encryptedClientSecret,
        updatedAt: now,
      })
      .run();
  }

  return NextResponse.json({
    provider: body.provider,
    clientId,
    maskedSecret: maskSecret(clientSecret),
    configured: true,
    updatedAt: now,
  });
}
