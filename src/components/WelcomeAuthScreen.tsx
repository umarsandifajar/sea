"use client";

import React, { useState } from "react";
import { ArrowRight, KeyRound, Lock, ShieldCheck, Waves } from "lucide-react";
import { DICTIONARY, Language } from "@/lib/i18n";
import { APP_VERSION } from "@/lib/version";
import { VaultMode } from "@/lib/vault-auth";
import { ProviderIcon, SeaLogo } from "./ProviderBadge";

interface WelcomeAuthScreenProps {
  initialLanguage: Language;
  vaultMode: VaultMode;
  ownerName: string;
}

export function WelcomeAuthScreen({
  initialLanguage,
  vaultMode,
  ownerName,
}: WelcomeAuthScreenProps) {
  const [language, setLanguage] = useState<Language>(initialLanguage);
  const [nameInput, setNameInput] = useState(ownerName);
  const [usePasscode, setUsePasscode] = useState(false);
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const t = DICTIONARY[language];
  const isFirstRun = vaultMode === "unconfigured";

  const handleLanguageChange = async (lang: Language) => {
    setLanguage(lang);
    await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ language: lang }),
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if ((isFirstRun && usePasscode) || vaultMode === "passcode") {
      if (passcode.trim().length < 4) {
        setError(t.passcodeMinErr);
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/vault", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isFirstRun
            ? {
                action: "setup",
                ownerName: nameInput.trim(),
                usePasscode,
                passcode,
              }
            : {
                action: "unlock",
                passcode,
              }
        ),
      });

      if (!res.ok) {
        setError(t.invalidPasscodeErr);
        setSubmitting(false);
        return;
      }

      window.location.reload();
    } catch {
      setError(t.invalidPasscodeErr);
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-[#050A12] px-4 py-6 text-slate-100 sm:px-8">
      {/* Ambient ocean glows */}
      <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-indigo-600/10 blur-3xl" />

      {/* Top Bar */}
      <header className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between">
        <div className="flex items-center gap-3">
          <SeaLogo className="h-9 w-9" />
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold tracking-wide text-white">SEA</span>
              <span className="rounded-md border border-cyan-500/30 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-300">
                v{APP_VERSION}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">Cloud Ocean Gateway</p>
          </div>
        </div>

        <div className="inline-flex rounded-xl border border-slate-800 bg-slate-900/80 p-1">
          <button
            type="button"
            onClick={() => handleLanguageChange("en")}
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
              language === "en"
                ? "bg-sky-500 text-slate-950"
                : "text-slate-400 hover:text-white"
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => handleLanguageChange("id")}
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
              language === "id"
                ? "bg-sky-500 text-slate-950"
                : "text-slate-400 hover:text-white"
            }`}
          >
            ID
          </button>
        </div>
      </header>

      {/* Center Card */}
      <main className="relative z-10 mx-auto my-8 grid w-full max-w-5xl grid-cols-1 items-center gap-10 lg:grid-cols-12">
        {/* Left Hero */}
        <div className="space-y-5 lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/25 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-300">
            <Waves className="h-3.5 w-3.5" />
            <span>Local-First Unified Storage</span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-5xl sm:leading-tight">
            {t.welcomeTagline}
          </h1>

          <p className="max-w-xl text-sm leading-relaxed text-slate-400 sm:text-base">
            {t.welcomeSubtitle}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <span className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2 text-xs text-slate-300">
              <ProviderIcon provider="gdrive" size="sm" />
              Google Drive
            </span>
            <span className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2 text-xs text-slate-300">
              <ProviderIcon provider="onedrive" size="sm" />
              OneDrive
            </span>
            <span className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2 text-xs text-slate-300">
              <ProviderIcon provider="dropbox" size="sm" />
              Dropbox
            </span>
          </div>
        </div>

        {/* Right Login / Setup Card */}
        <div className="rounded-2xl border border-slate-800/90 bg-[#0B1320]/95 p-6 shadow-2xl backdrop-blur lg:col-span-5">
          <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/10 text-sky-400">
              {vaultMode === "passcode" ? (
                <Lock className="h-5 w-5" />
              ) : (
                <KeyRound className="h-5 w-5" />
              )}
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                {isFirstRun
                  ? t.vaultSetupTitle
                  : `${t.welcomeBackPrefix} ${ownerName || "Captain"}`}
              </h2>
              <p className="text-xs text-slate-400">
                {isFirstRun ? "data/sea.db • AES-256-GCM" : t.vaultUnlockTitle}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {isFirstRun && (
              <>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-300">
                    {t.ownerNameLabel}
                  </label>
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder={t.ownerNamePlaceholder}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs text-white outline-none focus:border-sky-500"
                  />
                </div>

                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 px-3.5 py-2.5">
                  <span className="text-xs text-slate-300">{t.protectWithPasscode}</span>
                  <input
                    type="checkbox"
                    checked={usePasscode}
                    onChange={(e) => setUsePasscode(e.target.checked)}
                    className="h-4 w-4 rounded accent-sky-500"
                  />
                </label>
              </>
            )}

            {((isFirstRun && usePasscode) || vaultMode === "passcode") && (
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">
                  {t.passcodeLabel}
                </label>
                <input
                  type="password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder={t.passcodePlaceholder}
                  autoFocus={!isFirstRun}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs text-white outline-none focus:border-sky-500"
                />
              </div>
            )}

            {error && (
              <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-500 px-4 py-2.5 text-xs font-semibold text-slate-950 shadow-lg shadow-sky-500/20 transition hover:brightness-110 disabled:opacity-50"
            >
              <span>{vaultMode === "passcode" ? t.unlockVaultBtn : t.enterSeaBtn}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-4 flex items-center gap-2 text-[11px] text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-teal-400" />
            <span>100% local SQLite storage. No data leaves your device.</span>
          </div>
        </div>
      </main>

      <footer className="relative z-10 mx-auto w-full max-w-5xl text-center text-[11px] text-slate-500">
        <span>SEA • Cloud Ocean Gateway · </span>
        <a
          href="http://sandiana.my.id"
          target="_blank"
          rel="noopener noreferrer"
          className="transition hover:text-sky-400"
        >
          @Copyright Fajar Umarsandi
        </a>
      </footer>
    </div>
  );
}
