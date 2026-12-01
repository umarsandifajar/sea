import { NextResponse } from "next/server";
import {
  getPasscodeHash,
  getVaultState,
  hashPasscode,
  SESSION_COOKIE_NAME,
  setSetting,
  signSessionToken,
  verifyPasscode,
} from "@/lib/vault-auth";

export async function POST(req: Request) {
  const body = (await req.json()) as {
    action?: "setup" | "unlock" | "lock" | "update_passcode";
    ownerName?: string;
    passcode?: string;
    usePasscode?: boolean;
  };

  const { action } = body;

  if (action === "lock") {
    const res = NextResponse.json({ locked: true });
    res.cookies.delete(SESSION_COOKIE_NAME);
    return res;
  }

  if (action === "setup") {
    const owner = body.ownerName?.trim() || "Captain";
    setSetting("vault_owner_name", owner);

    if (body.usePasscode) {
      const code = body.passcode?.trim() ?? "";
      if (code.length < 4) {
        return NextResponse.json(
          { error: "Passcode must be at least 4 characters" },
          { status: 400 }
        );
      }
      setSetting("vault_passcode_hash", hashPasscode(code));
      setSetting("vault_mode", "passcode");
    } else {
      setSetting("vault_mode", "open");
    }

    const res = NextResponse.json({ unlocked: true });
    res.cookies.set(SESSION_COOKIE_NAME, signSessionToken(), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  }

  if (action === "unlock") {
    const { vaultMode } = getVaultState();
    if (vaultMode === "passcode") {
      const storedHash = getPasscodeHash();
      const code = body.passcode?.trim() ?? "";
      if (!storedHash || !verifyPasscode(code, storedHash)) {
        return NextResponse.json({ error: "Invalid passcode" }, { status: 401 });
      }
    } else if (vaultMode === "unconfigured") {
      return NextResponse.json({ error: "Vault not configured" }, { status: 400 });
    }

    const res = NextResponse.json({ unlocked: true });
    res.cookies.set(SESSION_COOKIE_NAME, signSessionToken(), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  }

  if (action === "update_passcode") {
    if (body.usePasscode) {
      const code = body.passcode?.trim() ?? "";
      if (code.length < 4) {
        return NextResponse.json(
          { error: "Passcode must be at least 4 characters" },
          { status: 400 }
        );
      }
      setSetting("vault_passcode_hash", hashPasscode(code));
      setSetting("vault_mode", "passcode");
    } else {
      setSetting("vault_mode", "open");
    }
    return NextResponse.json({ updated: true });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
