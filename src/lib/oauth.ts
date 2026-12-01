import crypto from "crypto";
import dns from "dns";
import { eq } from "drizzle-orm";

try {
  dns.setDefaultResultOrder("ipv4first");
} catch {
  // ignore if unsupported
}
import { getDb } from "@/lib/db";
import { accounts, providerConfigs } from "@/lib/db/schema";
import { decryptSecret, encryptSecret } from "@/lib/crypto";
import { ProviderTokens } from "@/lib/providers/types";
import { CloudProvider } from "@/types/storage";

export interface OAuthClientCreds {
  clientId: string;
  clientSecret: string;
}

export function getProviderCredentials(provider: CloudProvider): OAuthClientCreds | null {
  const db = getDb();
  const row = db
    .select()
    .from(providerConfigs)
    .where(eq(providerConfigs.provider, provider))
    .get();

  if (row?.clientId && row?.encryptedClientSecret) {
    try {
      return {
        clientId: row.clientId,
        clientSecret: decryptSecret(row.encryptedClientSecret),
      };
    } catch {
      // fall through to env fallback
    }
  }

  const envMap: Record<CloudProvider, { id?: string; secret?: string }> = {
    gdrive: {
      id: process.env.GOOGLE_CLIENT_ID,
      secret: process.env.GOOGLE_CLIENT_SECRET,
    },
    onedrive: {
      id: process.env.ONEDRIVE_CLIENT_ID,
      secret: process.env.ONEDRIVE_CLIENT_SECRET,
    },
    dropbox: {
      id: process.env.DROPBOX_CLIENT_ID,
      secret: process.env.DROPBOX_CLIENT_SECRET,
    },
  };

  const envPair = envMap[provider];
  if (envPair.id && envPair.secret) {
    return { clientId: envPair.id, clientSecret: envPair.secret };
  }

  return null;
}

export function createPkcePair(): { verifier: string; challenge: string } {
  const verifier = crypto.randomBytes(32).toString("base64url");
  const challenge = crypto.createHash("sha256").update(verifier).digest("base64url");
  return { verifier, challenge };
}

export function createOAuthState(): string {
  return crypto.randomBytes(24).toString("hex");
}

export function buildRedirectUri(reqUrl: string, provider: CloudProvider): string {
  const url = new URL(reqUrl);
  return `${url.origin}/api/auth/callback/${provider}`;
}

export function buildAuthUrl(params: {
  provider: CloudProvider;
  clientId: string;
  redirectUri: string;
  state: string;
  codeChallenge: string;
}): string {
  const { provider, clientId, redirectUri, state, codeChallenge } = params;

  if (provider === "gdrive") {
    const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    authUrl.searchParams.set("client_id", clientId);
    authUrl.searchParams.set("redirect_uri", redirectUri);
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set(
      "scope",
      "https://www.googleapis.com/auth/drive https://www.googleapis.com/auth/userinfo.email"
    );
    authUrl.searchParams.set("access_type", "offline");
    authUrl.searchParams.set("prompt", "consent");
    authUrl.searchParams.set("state", state);
    authUrl.searchParams.set("code_challenge", codeChallenge);
    authUrl.searchParams.set("code_challenge_method", "S256");
    return authUrl.toString();
  }

  if (provider === "onedrive") {
    const authUrl = new URL("https://login.microsoftonline.com/common/oauth2/v2.0/authorize");
    authUrl.searchParams.set("client_id", clientId);
    authUrl.searchParams.set("redirect_uri", redirectUri);
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("scope", "Files.ReadWrite.All User.Read offline_access");
    authUrl.searchParams.set("response_mode", "query");
    authUrl.searchParams.set("state", state);
    authUrl.searchParams.set("code_challenge", codeChallenge);
    authUrl.searchParams.set("code_challenge_method", "S256");
    return authUrl.toString();
  }

  const authUrl = new URL("https://www.dropbox.com/oauth2/authorize");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("token_access_type", "offline");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("code_challenge", codeChallenge);
  authUrl.searchParams.set("code_challenge_method", "S256");
  return authUrl.toString();
}

const TOKEN_ENDPOINTS: Record<CloudProvider, string> = {
  gdrive: "https://oauth2.googleapis.com/token",
  onedrive: "https://login.microsoftonline.com/common/oauth2/v2.0/token",
  dropbox: "https://api.dropboxapi.com/oauth2/token",
};

export async function exchangeCodeForTokens(params: {
  provider: CloudProvider;
  creds: OAuthClientCreds;
  code: string;
  redirectUri: string;
  codeVerifier: string;
}): Promise<ProviderTokens> {
  const { provider, creds, code, redirectUri, codeVerifier } = params;

  const form = new URLSearchParams({
    client_id: creds.clientId,
    client_secret: creds.clientSecret,
    code,
    redirect_uri: redirectUri,
    grant_type: "authorization_code",
    code_verifier: codeVerifier,
  });

  const res = await fetch(TOKEN_ENDPOINTS[provider], {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: form.toString(),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OAuth token exchange failed (${provider}): ${errText}`);
  }

  const json = (await res.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
  };

  return {
    accessToken: json.access_token,
    refreshToken: json.refresh_token,
    expiresAt: json.expires_in ? Date.now() + json.expires_in * 1000 : undefined,
  };
}

export async function refreshAccessToken(
  provider: CloudProvider,
  creds: OAuthClientCreds,
  refreshToken: string
): Promise<ProviderTokens> {
  const form = new URLSearchParams({
    client_id: creds.clientId,
    client_secret: creds.clientSecret,
    refresh_token: refreshToken,
    grant_type: "refresh_token",
  });

  const res = await fetch(TOKEN_ENDPOINTS[provider], {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: form.toString(),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Token refresh failed (${provider}): ${errText}`);
  }

  const json = (await res.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
  };

  return {
    accessToken: json.access_token,
    refreshToken: json.refresh_token ?? refreshToken,
    expiresAt: json.expires_in ? Date.now() + json.expires_in * 1000 : undefined,
  };
}

export async function getValidAccountTokens(accountId: string): Promise<{
  provider: CloudProvider;
  tokens: ProviderTokens;
} | null> {
  const db = getDb();
  const acc = db.select().from(accounts).where(eq(accounts.id, accountId)).get();
  if (!acc || !acc.encryptedTokens) return null;

  const provider = acc.provider as CloudProvider;
  const parsed = JSON.parse(decryptSecret(acc.encryptedTokens)) as ProviderTokens;

  // Refresh if expiring within 60 seconds
  if (parsed.expiresAt && parsed.expiresAt - Date.now() < 60_000 && parsed.refreshToken) {
    const creds = getProviderCredentials(provider);
    if (!creds) {
      throw new Error(`Missing OAuth credentials to refresh ${provider} token`);
    }
    const refreshed = await refreshAccessToken(provider, creds, parsed.refreshToken);
    db.update(accounts)
      .set({
        encryptedTokens: encryptSecret(JSON.stringify(refreshed)),
        status: "connected",
      })
      .where(eq(accounts.id, accountId))
      .run();
    return { provider, tokens: refreshed };
  }

  return { provider, tokens: parsed };
}
