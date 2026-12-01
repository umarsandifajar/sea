import crypto from "crypto";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { appSettings } from "@/lib/db/schema";
import { getMasterKey } from "@/lib/crypto";

export type VaultMode = "unconfigured" | "passcode" | "open";

export const SESSION_COOKIE_NAME = "sea_vault_session";

export function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(passcode, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPasscode(passcode: string, stored: string): boolean {
  const [salt, expectedHex] = stored.split(":");
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(passcode, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function signSessionToken(): string {
  const payload = `${Date.now()}:${crypto.randomBytes(12).toString("hex")}`;
  const sig = crypto
    .createHmac("sha256", getMasterKey())
    .update(payload)
    .digest("hex");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const dotIdx = token.lastIndexOf(".");
  if (dotIdx <= 0) return false;
  const payload = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  const expectedSig = crypto
    .createHmac("sha256", getMasterKey())
    .update(payload)
    .digest("hex");
  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function getVaultState(): {
  vaultMode: VaultMode;
  ownerName: string;
} {
  const db = getDb();
  const modeRow = db
    .select()
    .from(appSettings)
    .where(eq(appSettings.key, "vault_mode"))
    .get();
  const ownerRow = db
    .select()
    .from(appSettings)
    .where(eq(appSettings.key, "vault_owner_name"))
    .get();

  const rawMode = modeRow?.value;
  const vaultMode: VaultMode =
    rawMode === "passcode" || rawMode === "open" ? rawMode : "unconfigured";

  return {
    vaultMode,
    ownerName: ownerRow?.value || "",
  };
}

export async function isVaultUnlocked(): Promise<boolean> {
  const { vaultMode } = getVaultState();
  if (vaultMode === "unconfigured") return false;
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (vaultMode === "open") {
    // When user chose "No passcode", they enter via Welcome screen once and can lock back anytime
    return verifySessionToken(token);
  }
  return verifySessionToken(token);
}

export function getPasscodeHash(): string | null {
  const db = getDb();
  const row = db
    .select()
    .from(appSettings)
    .where(eq(appSettings.key, "vault_passcode_hash"))
    .get();
  return row?.value ?? null;
}

export function setSetting(key: string, value: string) {
  const db = getDb();
  db.insert(appSettings)
    .values({ key, value })
    .onConflictDoUpdate({
      target: appSettings.key,
      set: { value },
    })
    .run();
}
