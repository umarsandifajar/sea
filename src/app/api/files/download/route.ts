import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { filesIndex } from "@/lib/db/schema";
import { getValidAccountTokens } from "@/lib/oauth";
import { getProviderAdapter } from "@/lib/providers";

export const dynamic = "force-dynamic";

const GOOGLE_EXPORT_META: Record<string, { mimeType: string; ext: string }> = {
  "application/vnd.google-apps.document": {
    mimeType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ext: "docx",
  },
  "application/vnd.google-apps.spreadsheet": {
    mimeType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ext: "xlsx",
  },
  "application/vnd.google-apps.presentation": {
    mimeType:
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ext: "pptx",
  },
};

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id")?.trim();
  const inline = searchParams.get("inline") === "1";

  if (!id) {
    return NextResponse.json({ error: "File id is required" }, { status: 400 });
  }

  const db = getDb();
  const item = db.select().from(filesIndex).where(eq(filesIndex.id, id)).get();
  if (!item || item.isFolder) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  const auth = await getValidAccountTokens(item.accountId);
  if (!auth) {
    return NextResponse.json(
      { error: "Offline sample files cannot be downloaded from cloud" },
      { status: 400 }
    );
  }

  try {
    const adapter = getProviderAdapter(auth.provider);
    const stream = await adapter.openDownloadStream(auth.tokens, item.remoteId);

    const exportTarget = GOOGLE_EXPORT_META[item.mimeType];
    const finalName = exportTarget
      ? item.name.endsWith(`.${exportTarget.ext}`)
        ? item.name
        : `${item.name}.${exportTarget.ext}`
      : item.name;
    const contentType =
      exportTarget?.mimeType || item.mimeType || "application/octet-stream";

    const encodedName = encodeURIComponent(finalName);
    const disposition = inline ? "inline" : "attachment";

    const headers: Record<string, string> = {
      "Content-Type": contentType,
      "Content-Disposition": `${disposition}; filename*=UTF-8''${encodedName}`,
      "Cache-Control": "private, no-store",
    };

    if (!exportTarget && item.sizeBytes > 0) {
      headers["Content-Length"] = String(item.sizeBytes);
    }

    return new NextResponse(stream, { status: 200, headers });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Download failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
