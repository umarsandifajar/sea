import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { accounts } from "@/lib/db/schema";
import { encryptSecret } from "@/lib/crypto";
import {
  buildRedirectUri,
  exchangeCodeForTokens,
  getProviderCredentials,
} from "@/lib/oauth";
import { getProviderAdapter } from "@/lib/providers";
import { syncAccountToDb } from "@/lib/sync";
import { CloudProvider, PROVIDER_META } from "@/types/storage";

interface PendingOAuthCookie {
  state: string;
  verifier: string;
  provider: CloudProvider;
  label: string;
  desktop?: boolean;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function desktopResultResponse(params: {
  ok: boolean;
  provider: string;
  message: string;
  payload: Record<string, string>;
}): NextResponse {
  console.log(`[SEA_OAUTH_DONE] ${JSON.stringify(params.payload)}`);
  const title = params.ok
    ? `${escapeHtml(params.provider)} Connected`
    : `${escapeHtml(params.provider)} Authorization Error`;
  const badgeColor = params.ok ? "#34d399" : "#fbbf24";

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>SEA — ${title}</title>
  <style>
    body { margin:0; min-height:100vh; display:flex; align-items:center; justify-content:center;
      background:#050A12; color:#f1f5f9; font-family:system-ui,-apple-system,sans-serif; padding:24px; }
    .card { max-width:440px; width:100%; background:#0B1320; border:1px solid #1e293b;
      border-radius:20px; padding:28px; text-align:center; box-shadow:0 20px 50px rgba(0,0,0,.5); }
    .badge { display:inline-block; padding:4px 12px; border-radius:999px; font-size:12px;
      font-weight:600; color:${badgeColor}; background:rgba(255,255,255,0.06); margin-bottom:14px; }
    h1 { margin:0 0 8px; font-size:20px; }
    p { margin:0; font-size:13px; line-height:1.6; color:#94a3b8; }
    .hint { margin-top:16px; font-size:12px; color:#38bdf8; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">${params.ok ? "Success" : "Notice"}</div>
    <h1>${title}</h1>
    <p>${escapeHtml(params.message)}</p>
    <p class="hint">Returning you to the SEA desktop app. You can safely close this browser tab.</p>
  </div>
  <script>setTimeout(function(){ try { window.close(); } catch(e) {} }, 1200);</script>
</body>
</html>`;

  const res = new NextResponse(html, {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
  res.cookies.delete("sea_oauth_pending");
  return res;
}

export async function GET(
  req: Request,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider: rawProvider } = await context.params;
  const reqUrl = new URL(req.url);

  if (!["gdrive", "onedrive", "dropbox"].includes(rawProvider)) {
    return NextResponse.redirect(new URL("/?error=invalid_provider", reqUrl.origin));
  }

  const provider = rawProvider as CloudProvider;
  const providerName = PROVIDER_META[provider].name;
  const code = reqUrl.searchParams.get("code");
  const returnedState = reqUrl.searchParams.get("state");
  const oauthErr = reqUrl.searchParams.get("error");

  const cookieStore = await cookies();
  const rawCookie = cookieStore.get("sea_oauth_pending")?.value;

  let pending: PendingOAuthCookie | null = null;
  if (rawCookie) {
    try {
      pending = JSON.parse(rawCookie) as PendingOAuthCookie;
    } catch {
      pending = null;
    }
  }

  const isDesktop = Boolean(pending?.desktop);

  const finishWithError = (errMsg: string) => {
    if (isDesktop) {
      return desktopResultResponse({
        ok: false,
        provider: providerName,
        message: errMsg,
        payload: { error: errMsg, provider },
      });
    }
    const res = NextResponse.redirect(
      new URL(
        `/?error=${encodeURIComponent(errMsg.slice(0, 120))}&provider=${provider}`,
        reqUrl.origin
      )
    );
    res.cookies.delete("sea_oauth_pending");
    return res;
  };

  if (oauthErr) {
    return finishWithError(oauthErr);
  }

  if (!pending || !code || !returnedState) {
    return finishWithError("oauth_state_invalid");
  }

  if (pending.state !== returnedState || pending.provider !== provider) {
    return finishWithError("oauth_state_mismatch");
  }

  const creds = getProviderCredentials(provider);
  if (!creds) {
    return finishWithError("missing_oauth");
  }

  try {
    const redirectUri = buildRedirectUri(req.url, provider);
    const tokens = await exchangeCodeForTokens({
      provider,
      creds,
      code,
      redirectUri,
      codeVerifier: pending.verifier,
    });

    const adapter = getProviderAdapter(provider);
    const [userInfo, quota] = await Promise.all([
      adapter.getUserInfo(tokens),
      adapter.getQuota(tokens),
    ]);

    const db = getDb();
    const now = new Date().toISOString();
    const encryptedTokens = encryptSecret(JSON.stringify(tokens));

    const existing = db
      .select()
      .from(accounts)
      .where(
        and(eq(accounts.provider, provider), eq(accounts.email, userInfo.email))
      )
      .get();

    const accountId = existing?.id ?? `acc-${provider}-${Date.now()}`;
    const meta = PROVIDER_META[provider];
    const finalLabel =
      pending.label || existing?.label || `${meta.shortName} (${userInfo.email.split("@")[0]})`;

    if (existing) {
      db.update(accounts)
        .set({
          label: finalLabel,
          encryptedTokens,
          usedBytes: Math.round(quota.usedBytes),
          totalBytes: Math.round(quota.totalBytes),
          status: "connected",
          lastSyncedAt: now,
          isSample: false,
        })
        .where(eq(accounts.id, accountId))
        .run();
    } else {
      db.insert(accounts)
        .values({
          id: accountId,
          provider,
          label: finalLabel,
          email: userInfo.email,
          encryptedTokens,
          usedBytes: Math.round(quota.usedBytes),
          totalBytes: Math.round(quota.totalBytes),
          status: "connected",
          lastSyncedAt: now,
          accentColor: meta.color,
          isSample: false,
          createdAt: now,
        })
        .run();
    }

    await syncAccountToDb(accountId);

    if (isDesktop) {
      return desktopResultResponse({
        ok: true,
        provider: providerName,
        message: `${userInfo.email} has been connected and synced to SEA.`,
        payload: { connected: provider },
      });
    }

    const response = NextResponse.redirect(
      new URL(`/?connected=${provider}`, reqUrl.origin)
    );
    response.cookies.delete("sea_oauth_pending");
    return response;
  } catch (err) {
    const baseMsg = err instanceof Error ? err.message : "oauth_callback_failed";
    const cause =
      err instanceof Error && err.cause instanceof Error
        ? ` (${err.cause.message})`
        : "";
    return finishWithError(`${baseMsg}${cause}`);
  }
}
