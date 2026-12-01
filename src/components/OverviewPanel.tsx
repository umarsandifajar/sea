"use client";

import React, { useState } from "react";
import {
  ArrowUpRight,
  RefreshCw,
  Plus,
  Waves,
  Video,
  Image as ImageIcon,
  FileText,
  AppWindow,
  Archive,
  Sparkles,
  CheckCircle2,
  Pencil,
  Unplug,
  Check,
  X,
} from "lucide-react";
import {
  CATEGORY_STYLE,
  CloudAccount,
  CloudProvider,
  FileCategory,
  NavSection,
  PROVIDER_META,
  StorageItem,
  formatBytes,
  formatRelativeSync,
} from "@/types/storage";
import { Translations } from "@/lib/i18n";
import { ProviderBadge, ProviderIcon } from "./ProviderBadge";

interface OverviewPanelProps {
  t: Translations;
  accounts: CloudAccount[];
  items: StorageItem[];
  syncingAccountId: string | null;
  onSyncAccount: (accountId: string) => void;
  onRenameAccount: (accountId: string, newLabel: string) => Promise<void>;
  onDisconnectAccount: (accountId: string) => Promise<void>;
  onOpenConnectModal: (provider?: CloudProvider) => void;
  onNavigate: (section: NavSection, accountId?: string | null) => void;
  onOpenTransferForItems: (itemIds: string[]) => void;
  onSeedDemo: () => void;
}

const CATEGORY_ICONS: Record<FileCategory, React.ComponentType<{ className?: string }>> = {
  video: Video,
  photo: ImageIcon,
  doc: FileText,
  app: AppWindow,
  other: Archive,
};

export function OverviewPanel({
  t,
  accounts,
  items,
  syncingAccountId,
  onSyncAccount,
  onRenameAccount,
  onDisconnectAccount,
  onOpenConnectModal,
  onNavigate,
  onOpenTransferForItems,
  onSeedDemo,
}: OverviewPanelProps) {
  const [editingAccountId, setEditingAccountId] = useState<string | null>(null);
  const [editingLabel, setEditingLabel] = useState("");
  const [confirmDisconnectId, setConfirmDisconnectId] = useState<string | null>(null);

  if (accounts.length === 0) {
    return (
      <div className="space-y-6">
        <section className="relative overflow-hidden rounded-2xl border border-slate-800/90 bg-gradient-to-br from-[#0B1728] via-[#0A1320] to-[#08101B] p-8 text-center shadow-xl">
          <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-cyan-500/10 blur-3xl" />
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
            <Waves className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-white">{t.emptyOceanTitle}</h1>
          <p className="mx-auto mt-2 max-w-xl text-xs leading-relaxed text-slate-400 sm:text-sm">
            {t.emptyOceanDesc}
          </p>

          <div className="mx-auto mt-6 grid max-w-2xl grid-cols-1 gap-3 sm:grid-cols-3">
            {(["gdrive", "onedrive", "dropbox"] as const).map((p) => (
              <button
                key={p}
                onClick={() => onOpenConnectModal(p)}
                className="flex items-center justify-center gap-2.5 rounded-xl border border-slate-800 bg-slate-900/80 px-4 py-3 text-xs font-semibold text-white transition hover:border-sky-500/50 hover:bg-sky-500/10"
              >
                <ProviderIcon provider={p} size="md" />
                <span>{PROVIDER_META[p].name}</span>
              </button>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => onNavigate("settings", null)}
              className="rounded-xl bg-gradient-to-r from-cyan-400 to-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 shadow-lg shadow-sky-500/20 hover:brightness-110"
            >
              {t.goToSettingsBtn}
            </button>
            <span className="text-xs text-slate-500">{t.emptyOceanDemoHint}</span>
            <button
              onClick={onSeedDemo}
              className="rounded-xl border border-slate-700 bg-slate-800/70 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              {t.loadDemoBtn}
            </button>
          </div>
        </section>
      </div>
    );
  }

  const totalUsed = accounts.reduce((sum, a) => sum + a.usedBytes, 0);
  const totalCapacity = accounts.reduce((sum, a) => sum + a.totalBytes, 0);
  const freeBytes = Math.max(0, totalCapacity - totalUsed);
  const totalPct = totalCapacity > 0 ? Math.round((totalUsed / totalCapacity) * 100) : 0;

  const filesOnly = items.filter((i) => !i.isFolder);

  const categoryLabels: Record<FileCategory, { label: string; desc: string }> = {
    video: { label: t.catVideo, desc: t.catVideoDesc },
    photo: { label: t.catPhoto, desc: t.catPhotoDesc },
    doc: { label: t.catDoc, desc: t.catDocDesc },
    app: { label: t.catApp, desc: t.catAppDesc },
    other: { label: t.catOther, desc: t.catOtherDesc },
  };

  const categoryStats = (Object.keys(CATEGORY_STYLE) as FileCategory[]).map((cat) => {
    const matched = filesOnly.filter((f) => f.category === cat);
    const bytes = matched.reduce((sum, f) => sum + f.sizeBytes, 0);
    return {
      category: cat,
      count: matched.length,
      bytes,
      style: CATEGORY_STYLE[cat],
      text: categoryLabels[cat],
    };
  });

  const largestFiles = [...filesOnly]
    .sort((a, b) => b.sizeBytes - a.sizeBytes)
    .slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Hero Ocean Capacity */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-800/90 bg-gradient-to-br from-[#0B1728] via-[#0A1320] to-[#08101B] p-6 shadow-xl">
        <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-44 w-44 rounded-full bg-indigo-500/10 blur-3xl" />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/25 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-300">
              <Waves className="h-3.5 w-3.5" />
              <span>{t.unifiedCapacity}</span>
            </div>
            <div className="flex flex-wrap items-baseline gap-3">
              <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                {formatBytes(totalUsed)}
              </h1>
              <span className="text-sm text-slate-400">
                {t.usedFromTotal}{" "}
                <strong className="text-slate-200">{formatBytes(totalCapacity)}</strong>
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {t.combinedFreeSpace}{" "}
              <span className="font-semibold text-emerald-400">{formatBytes(freeBytes)}</span>{" "}
              {t.acrossAccounts} {accounts.length} {t.cloudHarborsSub.toLowerCase()}.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:gap-4">
            <div className="rounded-xl border border-slate-800/90 bg-slate-900/60 px-4 py-3">
              <p className="text-[11px] text-slate-400">{t.connectedLabel}</p>
              <p className="mt-1 text-xl font-bold text-white">{accounts.length}</p>
              <p className="text-[11px] text-sky-400">{t.cloudHarborsSub}</p>
            </div>
            <div className="rounded-xl border border-slate-800/90 bg-slate-900/60 px-4 py-3">
              <p className="text-[11px] text-slate-400">{t.indexedLabel}</p>
              <p className="mt-1 text-xl font-bold text-white">{filesOnly.length}</p>
              <p className="text-[11px] text-teal-400">{t.totalFilesSub}</p>
            </div>
            <div className="rounded-xl border border-slate-800/90 bg-slate-900/60 px-4 py-3">
              <p className="text-[11px] text-slate-400">{t.occupancyLabel}</p>
              <p className="mt-1 text-xl font-bold text-white">{totalPct}%</p>
              <p
                className={`text-[11px] ${
                  totalPct >= 85 ? "text-amber-400" : "text-emerald-400"
                }`}
              >
                {totalPct >= 85 ? t.warningStatus : t.healthyStatus}
              </p>
            </div>
          </div>
        </div>

        {/* Segmented Multi-Account Bar */}
        <div className="relative mt-6 space-y-2.5">
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-800/90 p-0.5">
            {accounts.map((acc) => {
              const share = totalCapacity > 0 ? (acc.usedBytes / totalCapacity) * 100 : 0;
              return (
                <div
                  key={acc.id}
                  title={`${acc.label}: ${formatBytes(acc.usedBytes)}`}
                  className="h-full first:rounded-l-full last:rounded-r-full transition-all"
                  style={{
                    width: `${Math.max(share, 1.5)}%`,
                    backgroundColor: acc.accentColor,
                  }}
                />
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
            {accounts.map((acc) => (
              <span key={acc.id} className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: acc.accentColor }}
                />
                <span className="text-slate-300">{acc.label}</span>
                <span className="text-slate-500">({formatBytes(acc.usedBytes)})</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Smart Category Streams */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-white">{t.categorizeTitle}</h2>
            <p className="text-xs text-slate-400">{t.categorizeSubtitle}</p>
          </div>
          <button
            onClick={() => onNavigate("all", null)}
            className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300"
          >
            {t.viewAllFiles} <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {categoryStats.map(({ category, count, bytes, style, text }) => {
            const Icon = CATEGORY_ICONS[category];
            return (
              <button
                key={category}
                onClick={() => onNavigate(category, null)}
                className="group rounded-2xl border border-slate-800/90 bg-[#0B1320] p-4 text-left transition hover:border-sky-500/40 hover:bg-[#0E1829]"
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-xl border ${style.bgClass}`}
                  >
                    <Icon className={`h-4 w-4 ${style.colorClass}`} />
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-slate-600 transition group-hover:text-sky-400" />
                </div>
                <p className="mt-3 text-sm font-semibold text-white">{text.label}</p>
                <p className="mt-0.5 text-[11px] text-slate-400">{text.desc}</p>
                <div className="mt-3 flex items-baseline justify-between border-t border-slate-800/80 pt-2.5 text-xs">
                  <span className="font-mono font-semibold text-slate-200">
                    {formatBytes(bytes)}
                  </span>
                  <span className="text-slate-400">{count}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Connected Accounts + Largest Files Split */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Per Account Quota */}
        <section className="space-y-3 xl:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-white">{t.quotaPerAccountTitle}</h2>
              <p className="text-xs text-slate-400">{t.quotaPerAccountSubtitle}</p>
            </div>
            <button
              onClick={() => onOpenConnectModal()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-xs font-medium text-sky-300 transition hover:bg-sky-500/20"
            >
              <Plus className="h-3.5 w-3.5" />
              {t.addAccountBtn}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {accounts.map((acc) => {
              const pct =
                acc.totalBytes > 0
                  ? Math.min(100, Math.round((acc.usedBytes / acc.totalBytes) * 100))
                  : 0;
              const isSyncing = syncingAccountId === acc.id;
              const isHigh = pct >= 85;
              const providerInfo = PROVIDER_META[acc.provider];
              const isEditing = editingAccountId === acc.id;
              const isConfirmingDisconnect = confirmDisconnectId === acc.id;

              const submitRename = async () => {
                if (editingLabel.trim() && editingLabel.trim() !== acc.label) {
                  await onRenameAccount(acc.id, editingLabel.trim());
                }
                setEditingAccountId(null);
              };

              return (
                <div
                  key={acc.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-800/90 bg-[#0B1320] p-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-slate-900">
                          <ProviderIcon provider={acc.provider} size="md" />
                        </div>
                        <div className="min-w-0 flex-1">
                          {isEditing ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="text"
                                value={editingLabel}
                                onChange={(e) => setEditingLabel(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") void submitRename();
                                  if (e.key === "Escape") setEditingAccountId(null);
                                }}
                                className="w-full min-w-0 rounded-lg border border-sky-500 bg-slate-900 px-2 py-0.5 text-xs text-white outline-none"
                                autoFocus
                              />
                              <button
                                onClick={() => void submitRename()}
                                className="rounded-md bg-sky-500 p-1 text-slate-950"
                              >
                                <Check className="h-3 w-3" />
                              </button>
                              <button
                                onClick={() => setEditingAccountId(null)}
                                className="rounded-md p-1 text-slate-400 hover:text-white"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <p className="truncate text-sm font-semibold text-white">
                                {acc.label}
                              </p>
                              <button
                                onClick={() => {
                                  setEditingAccountId(acc.id);
                                  setEditingLabel(acc.label);
                                }}
                                className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-sky-300"
                                title={t.editAccountLabelTooltip}
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                          <p className="truncate text-[11px] text-slate-400">{acc.email}</p>
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-400">
                        <CheckCircle2 className="h-3 w-3" />
                        {t.activeBadge}
                      </span>
                    </div>

                    <div className="mt-4 space-y-1.5">
                      <div className="flex items-baseline justify-between text-xs">
                        <span className="font-mono font-medium text-slate-200">
                          {formatBytes(acc.usedBytes)}{" "}
                          <span className="text-slate-500">/ {formatBytes(acc.totalBytes)}</span>
                        </span>
                        <span
                          className={`font-mono text-xs font-semibold ${
                            isHigh ? "text-amber-400" : "text-sky-400"
                          }`}
                        >
                          {pct}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: isHigh ? "#f59e0b" : acc.accentColor,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {isConfirmingDisconnect ? (
                    <div className="mt-4 space-y-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5 text-[11px]">
                      <p className="text-rose-200">{t.disconnectConfirmMsg}</p>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setConfirmDisconnectId(null)}
                          className="rounded-lg px-2 py-1 text-slate-300 hover:text-white"
                        >
                          {t.cancelBtn}
                        </button>
                        <button
                          onClick={async () => {
                            await onDisconnectAccount(acc.id);
                            setConfirmDisconnectId(null);
                          }}
                          className="rounded-lg bg-rose-500 px-2.5 py-1 font-semibold text-white hover:bg-rose-400"
                        >
                          {t.confirmDisconnectBtn}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3 text-[11px] text-slate-400">
                      <span className="truncate">
                        {providerInfo.shortName} • {t.syncLabel}{" "}
                        {formatRelativeSync(acc.lastSyncedAt, t.justNow)}
                      </span>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          onClick={() => onSyncAccount(acc.id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                          title={t.syncLabel}
                        >
                          <RefreshCw
                            className={`h-3.5 w-3.5 ${isSyncing ? "animate-spin text-sky-400" : ""}`}
                          />
                        </button>
                        <button
                          onClick={() => setConfirmDisconnectId(acc.id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
                          title={t.disconnectAccountTooltip}
                        >
                          <Unplug className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => onNavigate("all", acc.id)}
                          className="rounded-lg bg-slate-800/80 px-2.5 py-1 font-medium text-slate-200 hover:bg-slate-700"
                        >
                          {t.openBtn}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Storage Cleanup Radar */}
        <section className="space-y-3 xl:col-span-5">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
              <Sparkles className="h-4 w-4 text-amber-400" />
              {t.largestFilesTitle}
            </h2>
            <p className="text-xs text-slate-400">{t.largestFilesSubtitle}</p>
          </div>

          <div className="divide-y divide-slate-800/80 rounded-2xl border border-slate-800/90 bg-[#0B1320]">
            {largestFiles.map((file) => {
              const acc = accounts.find((a) => a.id === file.accountId);
              return (
                <div
                  key={file.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-800/30"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-slate-100">{file.name}</p>
                    <div className="mt-1 flex items-center gap-2">
                      <ProviderBadge provider={file.provider} label={acc?.label} />
                      <span className="font-mono text-[11px] text-slate-400">
                        {formatBytes(file.sizeBytes)}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => onOpenTransferForItems([file.id])}
                    className="shrink-0 rounded-lg border border-slate-700 bg-slate-800/70 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 transition hover:border-sky-500/40 hover:bg-sky-500/15 hover:text-sky-300"
                  >
                    {t.moveBtn}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
