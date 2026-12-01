"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  ExternalLink,
  Plus,
  Settings,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  CloudProvider,
  PROVIDER_META,
  ProviderConfigSummary,
} from "@/types/storage";
import { Translations } from "@/lib/i18n";
import { ProviderIcon } from "./ProviderBadge";

interface ConnectCloudModalProps {
  t: Translations;
  open: boolean;
  initialProvider?: CloudProvider;
  providerConfigs: ProviderConfigSummary[];
  onClose: () => void;
  onOpenSettings: () => void;
  onAddSampleAccount: (provider: CloudProvider, label: string, email: string) => void;
}

const PROVIDERS: CloudProvider[] = ["gdrive", "onedrive", "dropbox"];

export function ConnectCloudModal({
  t,
  open,
  initialProvider = "gdrive",
  providerConfigs,
  onClose,
  onOpenSettings,
  onAddSampleAccount,
}: ConnectCloudModalProps) {
  const [selectedProvider, setSelectedProvider] =
    useState<CloudProvider>(initialProvider);
  const [label, setLabel] = useState("");
  const [email, setEmail] = useState("");

  if (!open) return null;

  const currentConfig = providerConfigs.find((c) => c.provider === selectedProvider);
  const isConfigured = Boolean(currentConfig?.configured);
  const meta = PROVIDER_META[selectedProvider];

  const handleAuthorize = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (label.trim()) params.set("label", label.trim());
    const target = `${window.location.origin}/api/auth/connect/${selectedProvider}?${params.toString()}`;
    window.location.assign(target);
  };

  const handleAddSample = () => {
    onAddSampleAccount(
      selectedProvider,
      label.trim() || `${meta.shortName} Harbor`,
      email.trim() || `user@${selectedProvider}.local`
    );
    setLabel("");
    setEmail("");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0B1320] p-6 shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div>
            <h3 className="text-base font-semibold text-white">{t.connectModalTitle}</h3>
            <p className="text-xs text-slate-400">{t.connectModalSubtitle}</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleAuthorize} className="mt-5 space-y-4">
          <div className="grid grid-cols-3 gap-2.5">
            {PROVIDERS.map((p) => {
              const pMeta = PROVIDER_META[p];
              const pConfigured = Boolean(
                providerConfigs.find((c) => c.provider === p)?.configured
              );
              const active = selectedProvider === p;
              return (
                <button
                  type="button"
                  key={p}
                  onClick={() => setSelectedProvider(p)}
                  className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 transition ${
                    active
                      ? "border-sky-500 bg-sky-500/15 text-white"
                      : "border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700"
                  }`}
                >
                  <ProviderIcon provider={p} size="lg" />
                  <span className="text-xs font-medium">{pMeta.shortName}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[9px] font-semibold ${
                      pConfigured
                        ? "bg-emerald-500/15 text-emerald-400"
                        : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    {pConfigured ? t.oauthConfiguredBadge : t.oauthNeedsKeysBadge}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-300">
              {t.accountLabelInput}
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder={t.accountLabelPlaceholder}
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-sky-500"
            />
          </div>

          {!isConfigured ? (
            <div className="space-y-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <p>
                  {t.oauthMissingToast} <strong>{meta.name}</strong>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSettings();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-[11px] font-semibold text-slate-950 hover:bg-amber-300"
              >
                <Settings className="h-3.5 w-3.5" />
                {t.goToSettingsBtn}
              </button>
            </div>
          ) : (
            <div className="flex items-start gap-2.5 rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-3 text-[11px] text-slate-300">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
              <p>
                {t.oauthNotePrefix} <strong>{meta.name}</strong> {t.oauthNoteSuffix}
              </p>
            </div>
          )}

          {/* Optional Offline Demo fallback */}
          <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-400">{t.accountEmailInput}</span>
              <button
                type="button"
                onClick={handleAddSample}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-400 hover:text-sky-300"
              >
                <Plus className="h-3 w-3" />
                {t.addSampleHarborBtn}
              </button>
            </div>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="demo@email.local"
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-[11px] text-slate-300 outline-none focus:border-slate-600"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-xs font-medium text-slate-400 hover:text-white"
            >
              {t.cancelBtn}
            </button>
            <button
              type="submit"
              disabled={!isConfigured}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {t.oauthAuthorizeBtn} {meta.shortName}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
