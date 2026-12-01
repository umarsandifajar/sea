import { NextResponse } from "next/server";
import {
  buildAuthUrl,
  buildRedirectUri,
  createOAuthState,
  createPkcePair,
  getProviderCredentials,
} from "@/lib/oauth";
import { CloudProvider } from "@/types/storage";

export async function GET(
  req: Request,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider: rawProvider } = await context.params;
  if (!["gdrive", "onedrive", "dropbox"].includes(rawProvider)) {
    return NextResponse.json({ error: "Unsupported provider" }, { status: 400 });
  }

  const provider = rawProvider as CloudProvider;
  const reqUrl = new URL(req.url);
  const label = reqUrl.searchParams.get("label")?.trim() || "";
  const desktop = reqUrl.searchParams.get("desktop") === "1";

  const creds = getProviderCredentials(provider);
  if (!creds) {
    return NextResponse.redirect(
      new URL(`/?error=missing_oauth&provider=${provider}`, reqUrl.origin)
    );
  }

  const state = createOAuthState();
  const { verifier, challenge } = createPkcePair();
  const redirectUri = buildRedirectUri(req.url, provider);

  const authUrl = buildAuthUrl({
    provider,
    clientId: creds.clientId,
    redirectUri,
    state,
    codeChallenge: challenge,
  });

  const response = NextResponse.redirect(authUrl);
  response.cookies.set(
    "sea_oauth_pending",
    JSON.stringify({ state, verifier, provider, label, desktop }),
    {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 600,
    }
  );

  return response;
}
