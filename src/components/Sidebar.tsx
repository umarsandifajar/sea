"use client";

import React from "react";
import {
  LayoutDashboard,
  FolderKanban,
  Video,
  Image as ImageIcon,
  FileText,
  AppWindow,
  Archive,
  Plus,
  Settings,
  HardDrive,
  LogOut,
} from "lucide-react";
import {
  CloudAccount,
  FileCategory,
  NavSection,
  StorageItem,
  formatBytes,
} from "@/types/storage";
import { Translations } from "@/lib/i18n";
import { APP_VERSION } from "@/lib/version";
import { ProviderIcon, SeaLogo } from "./ProviderBadge";

interface SidebarProps {
  t: Translations;
  activeSection: NavSection;
  activeAccountFilter: string | null;
  accounts: CloudAccount[];
  items: StorageItem[];
  updateAvailable?: boolean;
  onSelectSection: (section: NavSection, accountId?: string | null) => void;
  onOpenConnectModal: () => void;
  onLockVault: () => void;
}

export function Sidebar({
  t,
  activeSection,
  activeAccountFilter,
  accounts,
  items,
  updateAvailable = false,
  onSelectSection,
  onOpenConnectModal,
  onLockVault,
}: SidebarProps) {
  const totalUsed = accounts.reduce((acc, a) => acc + a.usedBytes, 0);
  const totalQuota = accounts.reduce((acc, a) => acc + a.totalBytes, 0);
  const usedPct = totalQuota > 0 ? Math.min(100, Math.round((totalUsed / totalQuota) * 100)) : 0;

  const fileOnlyItems = items.filter((i) => !i.isFolder);
  const countByCategory = (cat: FileCategory) =>
    fileOnlyItems.filter((i) => i.category === cat).length;

  const streamItems: {
    id: FileCategory;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    accent: string;
  }[] = [
    { id: "video", label: t.catVideo, icon: Video, accent: "text-sky-400" },
    { id: "photo", label: t.catPhoto, icon: ImageIcon, accent: "text-teal-400" },
    { id: "doc", label: t.catDoc, icon: FileText, accent: "text-amber-400" },
    { id: "app", label: t.catApp, icon: AppWindow, accent: "text-violet-400" },
    { id: "other", label: t.catOther, icon: Archive, accent: "text-slate-400" },
  ];

  return (
    <aside className="flex h-full w-68 shrink-0 flex-col border-r border-slate-800/80 bg-[#070E18] text-slate-200">
      {/* Brand — always stays "SEA" & "Cloud Ocean Gateway" */}
      <div className="flex items-center gap-3 border-b border-slate-800/70 px-5 py-4">
        <SeaLogo className="h-9 w-9" />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold tracking-wide text-white">SEA</span>
            <span className="rounded-md border border-cyan-500/30 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-300">
              v{APP_VERSION}
            </span>
          </div>
          <p className="truncate text-[11px] text-slate-400">Cloud Ocean Gateway</p>
        </div>
      </div>

      {/* Scrollable Nav */}
      <div className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
        {/* Core Nav */}
        <div>
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {t.navSection}
          </p>
          <div className="space-y-1">
            <button
              onClick={() => onSelectSection("overview", null)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${
                activeSection === "overview"
                  ? "bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/30"
                  : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
              }`}
            >
              <LayoutDashboard className="h-4 w-4 shrink-0" />
              <span>{t.overview}</span>
            </button>

            <button
              onClick={() => onSelectSection("all", null)}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition ${
                activeSection === "all" && !activeAccountFilter
                  ? "bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/30"
                  : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
              }`}
            >
              <span className="flex items-center gap-3">
                <FolderKanban className="h-4 w-4 shrink-0" />
                <span>{t.allFiles}</span>
              </span>
              <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] text-slate-400">
                {items.length}
              </span>
            </button>
          </div>
        </div>

        {/* Smart Categories */}
        <div>
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {t.smartStreams}
          </p>
          <div className="space-y-1">
            {streamItems.map((stream) => {
              const Icon = stream.icon;
              const isActive = activeSection === stream.id;
              return (
                <button
                  key={stream.id}
                  onClick={() => onSelectSection(stream.id, null)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition ${
                    isActive
                      ? "bg-sky-500/15 text-white ring-1 ring-sky-500/30"
                      : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className={`h-4 w-4 shrink-0 ${stream.accent}`} />
                    <span>{stream.label}</span>
                  </span>
                  <span className="rounded-full bg-slate-800/90 px-2 py-0.5 text-[11px] text-slate-400">
                    {countByCategory(stream.id)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Connected Harbors */}
        <div>
          <div className="mb-2 flex items-center justify-between px-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {t.harbors} ({accounts.length})
            </p>
            <button
              onClick={onOpenConnectModal}
              className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-sky-400 hover:bg-sky-500/10"
              title={t.connectCloud}
            >
              <Plus className="h-3.5 w-3.5" />
              {t.addBtn}
            </button>
          </div>
          <div className="space-y-1.5">
            {accounts.map((acc) => {
              const pct =
                acc.totalBytes > 0
                  ? Math.min(100, Math.round((acc.usedBytes / acc.totalBytes) * 100))
                  : 0;
              const isSelected =
                activeSection === "all" && activeAccountFilter === acc.id;
              return (
                <button
                  key={acc.id}
                  onClick={() => onSelectSection("all", acc.id)}
                  className={`group w-full rounded-xl border px-3 py-2 text-left transition ${
                    isSelected
                      ? "border-sky-500/40 bg-sky-500/10"
                      : "border-transparent hover:border-slate-800 hover:bg-slate-800/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2">
                      <ProviderIcon provider={acc.provider} size="sm" />
                      <span className="truncate text-xs font-medium text-slate-200 group-hover:text-white">
                        {acc.label}
                      </span>
                    </span>
                    <span className="shrink-0 text-[10px] text-slate-400">{pct}%</span>
                  </div>
                  <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: acc.accentColor,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Total Capacity & Settings */}
      <div className="space-y-2 border-t border-slate-800/80 p-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-medium text-slate-300">
              <HardDrive className="h-3.5 w-3.5 text-cyan-400" />
              {t.totalOcean}
            </span>
            <span className="font-mono text-[11px] text-cyan-300">{usedPct}%</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-500 to-indigo-500"
              style={{ width: `${usedPct}%` }}
            />
          </div>
          <p className="mt-1.5 text-[11px] text-slate-400">
            {formatBytes(totalUsed)} {t.usedOf} {formatBytes(totalQuota)}
          </p>
        </div>

        <button
          onClick={() => onSelectSection("settings", null)}
          className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-medium transition ${
            activeSection === "settings"
              ? "bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/30"
              : "text-slate-400 hover:bg-slate-800/60 hover:text-white"
          }`}
        >
          <span className="flex items-center gap-3">
            <Settings className="h-4 w-4" />
            <span>{t.settingsNav}</span>
          </span>
          {updateAvailable && (
            <span className="rounded-full bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
              {t.updateBadgeText}
            </span>
          )}
        </button>

        <button
          onClick={onLockVault}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-300"
        >
          <LogOut className="h-4 w-4" />
          <span>{t.lockVaultBtn}</span>
        </button>
      </div>
    </aside>
  );
}
