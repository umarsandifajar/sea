"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Coffee,
  Menu,
  Plus,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import {
  CloudAccount,
  CloudProvider,
  NavSection,
  PROVIDER_META,
  ProviderConfigSummary,
  StorageItem,
  TransferJob,
  TransferMode,
} from "@/types/storage";
import { DICTIONARY, Language } from "@/lib/i18n";
import type { BootstrapPayload } from "@/lib/db/bootstrap";
import { Sidebar } from "./Sidebar";
import { OverviewPanel } from "./OverviewPanel";
import { FileExplorer } from "./FileExplorer";
import { TransferModal } from "./TransferModal";
import { TransferTray } from "./TransferTray";
import { ConnectCloudModal } from "./ConnectCloudModal";
import { SettingsView, UpdateCheckState } from "./SettingsView";
import { CoffeeSupportModal } from "./CoffeeSupportModal";

export interface InitialOAuthNotice {
  connected?: CloudProvider | null;
  error?: string | null;
  provider?: CloudProvider | null;
}

export function SeaDashboard({
  initialData,
  initialOAuthNotice,
}: {
  initialData: BootstrapPayload;
  initialOAuthNotice?: InitialOAuthNotice;
}) {
  const [language, setLanguage] = useState<Language>(initialData.language);
  const [vaultMode, setVaultMode] = useState(initialData.vaultMode);
  const [githubRepo, setGithubRepo] = useState(initialData.githubRepo);
  const [accounts, setAccounts] = useState<CloudAccount[]>(initialData.accounts);
  const [items, setItems] = useState<StorageItem[]>(initialData.items);
  const [transfers, setTransfers] = useState<TransferJob[]>(initialData.transfers);
  const [providerConfigs, setProviderConfigs] = useState<ProviderConfigSummary[]>(
    initialData.providerConfigs
  );
  const [updateInfo, setUpdateInfo] = useState<UpdateCheckState | null>(null);
  const [checkingUpdates, setCheckingUpdates] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const [activeSection, setActiveSection] = useState<NavSection>("overview");
  const [accountFilter, setAccountFilter] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [syncingAccountId, setSyncingAccountId] = useState<string | null>(null);
  const [isSyncingAll, setIsSyncingAll] = useState(false);

  const [transferModalItemIds, setTransferModalItemIds] = useState<string[]>([]);
  const [connectModalOpen, setConnectModalOpen] = useState(false);
  const [connectModalProvider, setConnectModalProvider] =
    useState<CloudProvider>("gdrive");
  const [coffeeModalOpen, setCoffeeModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const initialDict = DICTIONARY[initialData.language];
  const [oauthBanner, setOauthBanner] = useState<{
    kind: "success" | "error";
    text: string;
    openSettingsAction?: boolean;
  } | null>(() => {
    const connected = initialOAuthNotice?.connected;
    const error = initialOAuthNotice?.error;
    const provider = initialOAuthNotice?.provider;
    if (connected && PROVIDER_META[connected]) {
      return {
        kind: "success",
        text: `${initialDict.oauthSuccessToast} ${PROVIDER_META[connected].name}`,
      };
    }
    if (error) {
      const providerName =
        provider && PROVIDER_META[provider] ? PROVIDER_META[provider].name : "Cloud";
      return {
        kind: "error",
        text:
          error === "missing_oauth"
            ? `${initialDict.oauthMissingToast} ${providerName}`
            : `OAuth (${providerName}): ${error}`,
        openSettingsAction: error === "missing_oauth",
      };
    }
    return null;
  });

  const completingIdsRef = useRef<Set<string>>(new Set());
  const liveTransferIdsRef = useRef<Set<string>>(new Set());
  const t = DICTIONARY[language];

  const refreshBootstrap = useCallback(async () => {
    const res = await fetch("/api/bootstrap", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as BootstrapPayload;
    setLanguage(data.language);
    setVaultMode(data.vaultMode);
    setGithubRepo(data.githubRepo);
    setAccounts(data.accounts);
    setItems(data.items);
    setTransfers(data.transfers);
    setProviderConfigs(data.providerConfigs);
  }, []);

  // Clean URL query params after OAuth callback redirect & sync on window focus
  useEffect(() => {
    if (typeof window !== "undefined" && window.location.search) {
      window.history.replaceState({}, "", "/");
    }
    const handleFocus = () => {
      void refreshBootstrap();
    };
    window.addEventListener("focus", handleFocus);

    if (initialData.githubRepo) {
      void fetch("/api/updates", { cache: "no-store" })
        .then((r) => (r.ok ? (r.json() as Promise<UpdateCheckState>) : null))
        .then((data) => {
          if (data) setUpdateInfo(data);
        })
        .catch(() => {});
    }

    return () => window.removeEventListener("focus", handleFocus);
  }, [refreshBootstrap, initialData.githubRepo]);

  // Cross-cloud transfer progress ticker (live polling vs sample simulation)
  useEffect(() => {
    const activeJobs = transfers.filter(
      (j) => j.status === "transferring" || j.status === "queued"
    );
    if (activeJobs.length === 0) return;

    const hasLiveJob = activeJobs.some((j) => liveTransferIdsRef.current.has(j.id));

    const timer = setInterval(() => {
      if (hasLiveJob) {
        void refreshBootstrap();
        return;
      }

      setTransfers((prev) =>
        prev.map((job) => {
          if (liveTransferIdsRef.current.has(job.id)) return job;
          if (job.status === "queued") {
            return { ...job, status: "transferring" as const };
          }
          if (job.status === "transferring") {
            const step = Math.max(job.totalBytes * 0.34, 25 * 1024 * 1024);
            const nextBytes = Math.min(job.totalBytes, job.transferredBytes + step);
            const isDone = nextBytes >= job.totalBytes;

            if (isDone && !completingIdsRef.current.has(job.id)) {
              completingIdsRef.current.add(job.id);
              void fetch("/api/transfers", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ jobId: job.id, action: "complete" }),
              }).then(() => {
                void refreshBootstrap();
              });
            }

            return {
              ...job,
              transferredBytes: nextBytes,
              status: isDone ? "completed" : "transferring",
            };
          }
          return job;
        })
      );
    }, 650);

    return () => clearInterval(timer);
  }, [transfers, refreshBootstrap]);

  const handleSelectSection = (section: NavSection, accId?: string | null) => {
    setActiveSection(section);
    if (accId !== undefined) {
      setAccountFilter(accId);
    }
    setMobileMenuOpen(false);
  };

  const handleChangeLanguage = async (lang: Language) => {
    setLanguage(lang);
    await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ language: lang }),
    });
  };

  const handleSaveProviderConfig = async (
    provider: CloudProvider,
    clientId: string,
    clientSecret: string
  ) => {
    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider, clientId, clientSecret }),
    });
    if (res.ok) {
      await refreshBootstrap();
    }
  };

  const handleDemoAction = async (action: "seed" | "clear") => {
    await fetch("/api/demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    await refreshBootstrap();
  };

  const handleLockVault = async () => {
    await fetch("/api/vault", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "lock" }),
    });
    window.location.reload();
  };

  const handleUpdateVaultPasscode = async (
    usePasscode: boolean,
    passcode?: string
  ) => {
    const res = await fetch("/api/vault", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update_passcode",
        usePasscode,
        passcode,
      }),
    });
    if (res.ok) {
      await refreshBootstrap();
    }
  };

  const handleSyncAccount = async (accountId: string) => {
    setSyncingAccountId(accountId);
    await fetch("/api/accounts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accountId }),
    });
    await refreshBootstrap();
    setSyncingAccountId(null);
  };

  const handleRenameAccount = async (accountId: string, newLabel: string) => {
    const res = await fetch("/api/accounts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accountId, label: newLabel }),
    });
    if (res.ok) {
      await refreshBootstrap();
    }
  };

  const handleDisconnectAccount = async (accountId: string) => {
    const res = await fetch(`/api/accounts?id=${encodeURIComponent(accountId)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      if (accountFilter === accountId) {
        setAccountFilter(null);
      }
      await refreshBootstrap();
    }
  };

  const openConnectModal = (provider: CloudProvider = "gdrive") => {
    setConnectModalProvider(provider);
    setConnectModalOpen(true);
  };

  const handleSyncAll = async () => {
    setIsSyncingAll(true);
    await fetch("/api/accounts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    await refreshBootstrap();
    setIsSyncingAll(false);
  };

  const handleStartTransfer = async ({
    mode,
    targetAccountId,
    targetPath,
  }: {
    mode: TransferMode;
    targetAccountId: string;
    targetPath: string;
  }) => {
    const res = await fetch("/api/transfers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode,
        itemIds: transferModalItemIds,
        targetAccountId,
        targetPath,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        job: TransferJob;
        isLiveTransfer?: boolean;
      };
      if (data.isLiveTransfer) {
        liveTransferIdsRef.current.add(data.job.id);
      }
      setTransfers((prev) => [data.job, ...prev]);
    }
  };

  const handleRenameItem = async (itemId: string, newName: string) => {
    const res = await fetch("/api/files", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId, newName }),
    });
    if (res.ok) {
      await refreshBootstrap();
    }
  };

  const handleDeleteItems = async (itemIds: string[]) => {
    const res = await fetch("/api/files", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemIds }),
    });
    if (res.ok) {
      await refreshBootstrap();
    }
  };

  const handleCreateFolder = async (
    accountId: string,
    name: string,
    parentId: string | null
  ) => {
    const res = await fetch("/api/files", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accountId, name, parentId }),
    });
    if (res.ok) {
      await refreshBootstrap();
    }
  };

  const handleAddSampleAccount = async (
    provider: CloudProvider,
    label: string,
    email: string
  ) => {
    const res = await fetch("/api/accounts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider, label, email }),
    });
    if (res.ok) {
      await refreshBootstrap();
    }
  };

  const handleSaveGithubRepo = async (repo: string) => {
    setGithubRepo(repo);
    await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ githubRepo: repo }),
    });
  };

  const handleCheckUpdates = async (repoOverride?: string) => {
    setCheckingUpdates(true);
    try {
      const targetRepo = (repoOverride ?? githubRepo).trim();
      const qs = targetRepo ? `?repo=${encodeURIComponent(targetRepo)}` : "";
      const res = await fetch(`/api/updates${qs}`, { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as UpdateCheckState;
        setUpdateInfo(data);
      }
    } finally {
      setCheckingUpdates(false);
    }
  };

  const handleUploadFiles = async (
    files: File[],
    targetAccountId: string,
    parentId: string | null
  ) => {
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.set("accountId", targetAccountId);
      if (parentId) formData.set("parentId", parentId);
      for (const f of files) {
        formData.append("files", f);
      }
      const res = await fetch("/api/files/upload", {
        method: "POST",
        body: formData,
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        setOauthBanner({
          kind: "error",
          text: `${t.uploadFailedToast} ${err.error || res.statusText}`,
        });
      } else {
        setOauthBanner({
          kind: "success",
          text: `${t.uploadSuccessToast} ${files.length} file(s)`,
        });
        await refreshBootstrap();
      }
    } catch (err) {
      setOauthBanner({
        kind: "error",
        text: `${t.uploadFailedToast} ${
          err instanceof Error ? err.message : "Upload error"
        }`,
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleClearCompletedTransfers = async () => {
    await fetch("/api/transfers", { method: "DELETE" });
    await refreshBootstrap();
  };

  const transferModalItems = items.filter(
    (i) => transferModalItemIds.includes(i.id) && !i.isFolder
  );

  return (
    <div className="flex h-screen overflow-hidden bg-[#050A12] text-slate-100">
      {/* Desktop Sidebar */}
      <div className="hidden md:flex">
        <Sidebar
          t={t}
          activeSection={activeSection}
          activeAccountFilter={accountFilter}
          accounts={accounts}
          items={items}
          updateAvailable={Boolean(updateInfo?.updateAvailable)}
          onSelectSection={handleSelectSection}
          onOpenConnectModal={() => openConnectModal("gdrive")}
          onLockVault={handleLockVault}
        />
      </div>

      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex h-full">
            <Sidebar
              t={t}
              activeSection={activeSection}
              activeAccountFilter={accountFilter}
              accounts={accounts}
              items={items}
              updateAvailable={Boolean(updateInfo?.updateAvailable)}
              onSelectSection={handleSelectSection}
              onOpenConnectModal={() => {
                setMobileMenuOpen(false);
                openConnectModal("gdrive");
              }}
              onLockVault={handleLockVault}
            />
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Topbar */}
        <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-800/80 bg-[#070E18]/90 px-4 backdrop-blur sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-xl border border-slate-800 p-2 text-slate-300 hover:bg-slate-800 md:hidden"
              aria-label="Toggle Menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="relative w-full max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchQuery(val);
                  if (val.trim() && activeSection === "overview") {
                    setActiveSection("all");
                  }
                }}
                placeholder={t.searchPlaceholder}
                className="w-full rounded-xl border border-slate-800 bg-slate-900/80 py-2 pl-9 pr-8 text-xs text-slate-100 placeholder:text-slate-500 outline-none transition focus:border-sky-500/60 focus:bg-slate-900"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCoffeeModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-300 transition hover:border-amber-400/50 hover:bg-amber-500/20"
            >
              <Coffee className="h-3.5 w-3.5 text-amber-400" />
              <span className="hidden sm:inline">Traktir Kopi</span>
            </button>

            <button
              onClick={handleSyncAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-700 hover:bg-slate-800"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-sky-400 ${isSyncingAll ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">{t.syncAll}</span>
            </button>

            <button
              onClick={() => setConnectModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 shadow-lg shadow-sky-500/20 transition hover:brightness-110"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.connectCloud}</span>
            </button>
          </div>
        </header>

        {/* Scrollable Workspace */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto max-w-7xl space-y-4 pb-20">
            {oauthBanner && (
              <div
                className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs ${
                  oauthBanner.kind === "success"
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                    : "border-amber-500/30 bg-amber-500/10 text-amber-200"
                }`}
              >
                <div className="flex items-center gap-2">
                  {oauthBanner.kind === "success" ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0 text-amber-400" />
                  )}
                  <span>{oauthBanner.text}</span>
                </div>
                <div className="flex items-center gap-2">
                  {oauthBanner.openSettingsAction && (
                    <button
                      onClick={() => {
                        setActiveSection("settings");
                        setOauthBanner(null);
                      }}
                      className="rounded-lg bg-amber-400 px-2.5 py-1 text-[11px] font-semibold text-slate-950 hover:bg-amber-300"
                    >
                      {t.goToSettingsBtn}
                    </button>
                  )}
                  <button
                    onClick={() => setOauthBanner(null)}
                    className="rounded-lg p-1 hover:bg-black/20"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {activeSection === "overview" && (
              <OverviewPanel
                t={t}
                accounts={accounts}
                items={items}
                syncingAccountId={syncingAccountId}
                onSyncAccount={handleSyncAccount}
                onRenameAccount={handleRenameAccount}
                onDisconnectAccount={handleDisconnectAccount}
                onOpenConnectModal={(p) => openConnectModal(p ?? "gdrive")}
                onNavigate={handleSelectSection}
                onOpenTransferForItems={(ids) => setTransferModalItemIds(ids)}
                onSeedDemo={() => void handleDemoAction("seed")}
              />
            )}

            {activeSection !== "overview" && activeSection !== "settings" && (
              <FileExplorer
                t={t}
                section={activeSection}
                accounts={accounts}
                items={items}
                accountFilter={accountFilter}
                searchQuery={searchQuery}
                isUploading={isUploading}
                onChangeAccountFilter={setAccountFilter}
                onOpenTransfer={(ids) => setTransferModalItemIds(ids)}
                onRenameItem={handleRenameItem}
                onDeleteItems={handleDeleteItems}
                onCreateFolder={handleCreateFolder}
                onUploadFiles={handleUploadFiles}
              />
            )}

            {activeSection === "settings" && (
              <SettingsView
                t={t}
                language={language}
                vaultMode={vaultMode}
                githubRepo={githubRepo}
                updateInfo={updateInfo}
                checkingUpdates={checkingUpdates}
                providerConfigs={providerConfigs}
                onChangeLanguage={handleChangeLanguage}
                onSaveProviderConfig={handleSaveProviderConfig}
                onDemoAction={handleDemoAction}
                onUpdateVaultPasscode={handleUpdateVaultPasscode}
                onSaveGithubRepo={handleSaveGithubRepo}
                onCheckUpdates={handleCheckUpdates}
              />
            )}

            <footer className="border-t border-slate-800/70 pt-6 text-center text-xs text-slate-500">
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
        </main>
      </div>

      {/* Modals & Tray */}
      <TransferModal
        t={t}
        open={transferModalItems.length > 0}
        itemsToTransfer={transferModalItems}
        accounts={accounts}
        onClose={() => setTransferModalItemIds([])}
        onStartTransfer={handleStartTransfer}
      />

      <ConnectCloudModal
        key={`${connectModalOpen ? "open" : "closed"}-${connectModalProvider}`}
        t={t}
        open={connectModalOpen}
        initialProvider={connectModalProvider}
        providerConfigs={providerConfigs}
        onClose={() => setConnectModalOpen(false)}
        onOpenSettings={() => setActiveSection("settings")}
        onAddSampleAccount={handleAddSampleAccount}
      />

      <TransferTray
        t={t}
        jobs={transfers}
        accounts={accounts}
        onClearCompleted={handleClearCompletedTransfers}
      />

      <CoffeeSupportModal
        open={coffeeModalOpen}
        onClose={() => setCoffeeModalOpen(false)}
      />
    </div>
  );
}
