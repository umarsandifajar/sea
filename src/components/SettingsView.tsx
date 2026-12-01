"use client";

import React, { useState } from "react";
import {
  KeyRound,
  Laptop,
  Lock,
  CheckCircle2,
  Info,
  Languages,
  Database,
  Copy,
  Check,
  RefreshCw,
  ArrowUpCircle,
  ExternalLink,
} from "lucide-react";
import { CloudProvider, PROVIDER_META, ProviderConfigSummary } from "@/types/storage";
import { Language, Translations } from "@/lib/i18n";
import { APP_VERSION } from "@/lib/version";
import { VaultMode } from "@/lib/vault-auth";
import { ProviderIcon } from "./ProviderBadge";

export interface UpdateCheckState {
  status: "unconfigured" | "up_to_date" | "update_available" | "error";
  currentVersion: string;
  latestVersion?: string;
  githubRepo: string;
  updateAvailable: boolean;
  releaseUrl?: string;
  releaseNotes?: string;
  error?: string;
}

interface SettingsViewProps {
  t: Translations;
  language: Language;
  vaultMode: VaultMode;
  githubRepo: string;
  updateInfo: UpdateCheckState | null;
  checkingUpdates: boolean;
  providerConfigs: ProviderConfigSummary[];
  onChangeLanguage: (lang: Language) => void;
  onSaveProviderConfig: (
    provider: CloudProvider,
    clientId: string,
    clientSecret: string
  ) => Promise<void>;
  onDemoAction: (action: "seed" | "clear") => Promise<void>;
  onUpdateVaultPasscode: (usePasscode: boolean, passcode?: string) => Promise<void>;
  onSaveGithubRepo: (repo: string) => Promise<void>;
  onCheckUpdates: (repoOverride?: string) => Promise<void>;
}

const PROVIDER_CONSOLE_HINTS: Record<CloudProvider, string> = {
  gdrive: "Google Cloud Console → APIs & Services → Credentials (Web App)",
  onedrive: "Microsoft Entra / Azure → App registrations (Personal + Org)",
  dropbox: "Dropbox App Console → Scoped App (files.content.read/write)",
};

export function SettingsView({
  t,
  language,
  vaultMode,
  githubRepo,
  updateInfo,
  checkingUpdates,
  providerConfigs,
  onChangeLanguage,
  onSaveProviderConfig,
  onDemoAction,
  onUpdateVaultPasscode,
  onSaveGithubRepo,
  onCheckUpdates,
}: SettingsViewProps) {
  const [newPasscode, setNewPasscode] = useState("");
  const [vaultToast, setVaultToast] = useState<string | null>(null);
  const [repoDraft, setRepoDraft] = useState(githubRepo);
  const [drafts, setDrafts] = useState<
    Record<CloudProvider, { clientId: string; clientSecret: string }>
  >(() => {
    const find = (p: CloudProvider) =>
      providerConfigs.find((c) => c.provider === p)?.clientId ?? "";
    return {
      gdrive: { clientId: find("gdrive"), clientSecret: "" },
      onedrive: { clientId: find("onedrive"), clientSecret: "" },
      dropbox: { clientId: find("dropbox"), clientSecret: "" },
    };
  });
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [copiedProvider, setCopiedProvider] = useState<CloudProvider | null>(null);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";

  const handleCopyUri = async (provider: CloudProvider) => {
    const uri = `${origin}/api/auth/callback/${provider}`;
    try {
      await navigator.clipboard.writeText(uri);
      setCopiedProvider(provider);
      setTimeout(() => setCopiedProvider(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSave = async (provider: CloudProvider) => {
    const draft = drafts[provider];
    if (!draft.clientId.trim() || !draft.clientSecret.trim()) return;
    await onSaveProviderConfig(provider, draft.clientId.trim(), draft.clientSecret.trim());
    setDrafts((prev) => ({
      ...prev,
      [provider]: { ...prev[provider], clientSecret: "" },
    }));
    setSavedNotice(`${PROVIDER_META[provider].name}: ${t.savedKeyToast}`);
    setTimeout(() => setSavedNotice(null), 3500);
  };

  return (
    <div className="space-y-6">
      {/* Language Selector */}
      <div className="rounded-2xl border border-slate-800/90 bg-[#0B1320] p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/10 text-sky-400">
              <Languages className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">{t.langTitle}</h2>
              <p className="mt-1 text-xs text-slate-400">{t.langSubtitle}</p>
            </div>
          </div>

          <div className="inline-flex shrink-0 rounded-xl border border-slate-700 bg-slate-900 p-1">
            <button
              onClick={() => onChangeLanguage("en")}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                language === "en"
                  ? "bg-sky-500 text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              {t.langEnglish}
            </button>
            <button
              onClick={() => onChangeLanguage("id")}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                language === "id"
                  ? "bg-sky-500 text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              {t.langIndonesian}
            </button>
          </div>
        </div>
      </div>

      {/* App Updates & GitHub Release Notifier */}
      <div className="rounded-2xl border border-slate-800/90 bg-[#0B1320] p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
              <ArrowUpCircle className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold text-white">{t.updatesTitle}</h2>
                <span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 font-mono text-[11px] text-cyan-300">
                  {t.currentVersionLabel}: v{APP_VERSION}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-400">{t.updatesSubtitle}</p>
            </div>
          </div>

          <button
            onClick={() => void onCheckUpdates(repoDraft)}
            disabled={checkingUpdates}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3.5 py-2 text-xs font-medium text-sky-300 hover:bg-sky-500/20 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${checkingUpdates ? "animate-spin" : ""}`} />
            {checkingUpdates ? t.checkingUpdates : t.checkUpdatesBtn}
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="block text-[11px] text-slate-400">
              {t.githubRepoLabel}
            </label>
            <input
              type="text"
              value={repoDraft}
              onChange={(e) => setRepoDraft(e.target.value)}
              placeholder={t.githubRepoPlaceholder}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-200 outline-none focus:border-sky-500"
            />
          </div>
          <button
            onClick={async () => {
              await onSaveGithubRepo(repoDraft);
              await onCheckUpdates(repoDraft);
            }}
            className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            {t.saveRepoBtn}
          </button>
        </div>

        {updateInfo && (
          <div className="mt-4">
            {updateInfo.status === "update_available" && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
                <div>
                  <p className="font-semibold text-amber-300">
                    {t.updateAvailableTitle} v{updateInfo.latestVersion}
                  </p>
                  {updateInfo.releaseNotes && (
                    <p className="mt-1 line-clamp-2 text-[11px] text-amber-200/80">
                      {updateInfo.releaseNotes}
                    </p>
                  )}
                </div>
                {updateInfo.releaseUrl && (
                  <a
                    href={updateInfo.releaseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-[11px] font-semibold text-slate-950 hover:bg-amber-300"
                  >
                    {t.downloadUpdateBtn}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            )}

            {updateInfo.status === "up_to_date" && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  {t.upToDateTitle} (v{updateInfo.currentVersion})
                </span>
              </div>
            )}

            {updateInfo.status === "unconfigured" && (
              <p className="text-xs text-slate-400">{t.repoUnconfiguredMsg}</p>
            )}

            {updateInfo.status === "error" && (
              <p className="text-xs text-rose-300">
                {t.updateCheckFailed} {updateInfo.error}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Local Vault Security */}
      <div className="rounded-2xl border border-slate-800/90 bg-[#0B1320] p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-teal-500/30 bg-teal-500/10 text-teal-400">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-white">
                  {t.vaultSecurityTitle}
                </h2>
                <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-300">
                  {vaultMode === "passcode" ? t.vaultProtectedLabel : t.vaultOpenLabel}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-400">{t.vaultSecurityDesc}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="password"
              value={newPasscode}
              onChange={(e) => setNewPasscode(e.target.value)}
              placeholder={t.passcodePlaceholder}
              className="w-40 rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white outline-none focus:border-sky-500"
            />
            <button
              onClick={async () => {
                if (newPasscode.trim().length < 4) return;
                await onUpdateVaultPasscode(true, newPasscode.trim());
                setNewPasscode("");
                setVaultToast(t.vaultUpdatedToast);
                setTimeout(() => setVaultToast(null), 3000);
              }}
              disabled={newPasscode.trim().length < 4}
              className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-xs font-medium text-sky-300 hover:bg-sky-500/20 disabled:opacity-40"
            >
              {t.updatePasscodeBtn}
            </button>
            {vaultMode === "passcode" && (
              <button
                onClick={async () => {
                  await onUpdateVaultPasscode(false);
                  setVaultToast(t.vaultUpdatedToast);
                  setTimeout(() => setVaultToast(null), 3000);
                }}
                className="rounded-xl border border-slate-700 bg-slate-800/70 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
              >
                {t.disablePasscodeBtn}
              </button>
            )}
          </div>
        </div>
        {vaultToast && (
          <p className="mt-3 text-xs text-emerald-400">{vaultToast}</p>
        )}
      </div>

      {/* OAuth Setup Wizard */}
      <div className="rounded-2xl border border-slate-800/90 bg-[#0B1320] p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">{t.oauthWizardTitle}</h2>
            <p className="mt-1 text-xs text-slate-400">{t.oauthWizardSubtitle}</p>
          </div>
        </div>

        {savedNotice && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{savedNotice}</span>
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
          {(["gdrive", "onedrive", "dropbox"] as CloudProvider[]).map((provider) => {
            const meta = PROVIDER_META[provider];
            const saved = providerConfigs.find((c) => c.provider === provider);
            const draft = drafts[provider];
            const redirectUri = `${origin}/api/auth/callback/${provider}`;

            return (
              <div
                key={provider}
                className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/50 p-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <ProviderIcon provider={provider} size="md" />
                      <div>
                        <p className="text-sm font-semibold text-white">{meta.name}</p>
                        <p className="text-[11px] text-slate-400">{meta.description}</p>
                      </div>
                    </div>
                    {saved?.configured && (
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-400">
                        {t.oauthConfiguredBadge}
                      </span>
                    )}
                  </div>

                  <div className="rounded-xl border border-slate-800/80 bg-slate-950/70 p-2.5 text-[10px]">
                    <p className="text-slate-400">{PROVIDER_CONSOLE_HINTS[provider]}</p>
                    <p className="mt-1.5 text-slate-500">{t.setupStepsLabel}</p>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <code className="truncate font-mono text-sky-300">{redirectUri}</code>
                      <button
                        type="button"
                        onClick={() => handleCopyUri(provider)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-200 hover:bg-slate-700"
                      >
                        {copiedProvider === provider ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-400" />
                            {t.copiedText}
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            {t.copyUriBtn}
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div>
                      <label className="block text-[11px] text-slate-400">
                        {t.clientIdLabel}
                      </label>
                      <input
                        type="text"
                        value={draft.clientId}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [provider]: { ...prev[provider], clientId: e.target.value },
                          }))
                        }
                        placeholder={saved?.clientId || t.clientIdPlaceholder}
                        className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono text-xs text-slate-200 outline-none focus:border-sky-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400">
                        {t.clientSecretLabel}
                      </label>
                      <input
                        type="password"
                        value={draft.clientSecret}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [provider]: { ...prev[provider], clientSecret: e.target.value },
                          }))
                        }
                        placeholder={saved?.maskedSecret || "••••••••••••••••"}
                        className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono text-xs text-slate-200 outline-none focus:border-sky-500"
                      />
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => handleSave(provider)}
                  disabled={!draft.clientId.trim() || !draft.clientSecret.trim()}
                  className="mt-4 w-full rounded-xl border border-sky-500/30 bg-sky-500/10 py-2 text-xs font-medium text-sky-300 hover:bg-sky-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {t.saveKeyBtn} ({meta.shortName})
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* SQLite Sample Data Controls */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-800/90 bg-[#0B1320] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <Database className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
          <p className="text-xs text-slate-300">{t.demoModeBanner}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            onClick={() => onDemoAction("seed")}
            className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-xs font-medium text-sky-300 hover:bg-sky-500/20"
          >
            {t.loadDemoBtn}
          </button>
          <button
            onClick={() => onDemoAction("clear")}
            className="rounded-xl border border-slate-700 bg-slate-800/70 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
          >
            {t.clearDemoBtn}
          </button>
        </div>
      </div>

      {/* Desktop & Security Info */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-800/90 bg-[#0B1320] p-5">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-white">
            <Lock className="h-4 w-4 text-teal-400" />
            <span>{t.privacyTitle}</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">{t.privacyDesc}</p>
        </div>

        <div className="rounded-2xl border border-slate-800/90 bg-[#0B1320] p-5">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-white">
            <Laptop className="h-4 w-4 text-sky-400" />
            <span>{t.desktopTitle}</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">{t.desktopDesc}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 rounded-2xl border border-slate-800 bg-slate-900/40 px-4 py-3 text-xs text-slate-400">
        <Info className="h-4 w-4 shrink-0 text-sky-400" />
        <span>
          {t.redirectUriNotice}{" "}
          <code className="text-sky-300">
            {origin}/api/auth/callback/&lt;provider&gt;
          </code>
        </span>
      </div>
    </div>
  );
}
