"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Folder,
  Video,
  Image as ImageIcon,
  FileText,
  AppWindow,
  Archive,
  LayoutGrid,
  List,
  ArrowRightLeft,
  Pencil,
  Trash2,
  X,
  ChevronRight,
  FolderPlus,
  Info,
  Check,
  Upload,
  Loader2,
  CloudUpload,
  Download,
  Eye,
  Maximize2,
} from "lucide-react";
import {
  CloudAccount,
  FileCategory,
  NavSection,
  StorageItem,
  formatBytes,
} from "@/types/storage";
import { Translations } from "@/lib/i18n";
import { ProviderBadge, ProviderIcon } from "./ProviderBadge";

interface FileExplorerProps {
  t: Translations;
  section: NavSection;
  accounts: CloudAccount[];
  items: StorageItem[];
  accountFilter: string | null;
  searchQuery: string;
  isUploading: boolean;
  onChangeAccountFilter: (accountId: string | null) => void;
  onOpenTransfer: (itemIds: string[]) => void;
  onRenameItem: (itemId: string, newName: string) => void;
  onDeleteItems: (itemIds: string[]) => void;
  onCreateFolder: (accountId: string, name: string, parentId: string | null) => void;
  onUploadFiles: (
    files: File[],
    accountId: string,
    parentId: string | null
  ) => Promise<void>;
}

type SortKey = "name" | "size" | "modified";

function ItemIcon({ item }: { item: StorageItem }) {
  if (item.isFolder) {
    return <Folder className="h-5 w-5 text-sky-400" />;
  }
  switch (item.category) {
    case "video":
      return <Video className="h-5 w-5 text-sky-400" />;
    case "photo":
      return <ImageIcon className="h-5 w-5 text-teal-400" />;
    case "doc":
      return <FileText className="h-5 w-5 text-amber-400" />;
    case "app":
      return <AppWindow className="h-5 w-5 text-violet-400" />;
    default:
      return <Archive className="h-5 w-5 text-slate-400" />;
  }
}

export function FileExplorer({
  t,
  section,
  accounts,
  items,
  accountFilter,
  searchQuery,
  isUploading,
  onChangeAccountFilter,
  onOpenTransfer,
  onRenameItem,
  onDeleteItems,
  onCreateFolder,
  onUploadFiles,
}: FileExplorerProps) {
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [sortBy, setSortBy] = useState<SortKey>("modified");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [inspectedId, setInspectedId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderAccountId, setNewFolderAccountId] = useState<string>(
    accounts[0]?.id ?? ""
  );
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [pendingUploadFiles, setPendingUploadFiles] = useState<File[]>([]);
  const [previewItem, setPreviewItem] = useState<StorageItem | null>(null);
  const [previewLoadedId, setPreviewLoadedId] = useState<string | null>(null);
  const [previewErrorId, setPreviewErrorId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getDownloadUrl = (itemId: string, inline = false) =>
    `/api/files/download?id=${encodeURIComponent(itemId)}${inline ? "&inline=1" : ""}`;

  const categoryLabels: Record<FileCategory, string> = {
    video: t.catVideo,
    photo: t.catPhoto,
    doc: t.catDoc,
    app: t.catApp,
    other: t.catOther,
  };

  const isCategoryView =
    section === "video" ||
    section === "photo" ||
    section === "doc" ||
    section === "app" ||
    section === "other";

  const currentFolder = useMemo(
    () => items.find((i) => i.id === currentFolderId) ?? null,
    [items, currentFolderId]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = items.filter((item) => {
      if (accountFilter && item.accountId !== accountFilter) return false;

      if (isCategoryView) {
        if (item.isFolder) return false;
        if (item.category !== (section as FileCategory)) return false;
      } else if (!q) {
        if (item.parentId !== currentFolderId) return false;
      }

      if (q) {
        const hay = `${item.name} ${item.path} ${item.extension}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    return [...list].sort((a, b) => {
      if (a.isFolder !== b.isFolder) return a.isFolder ? -1 : 1;
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "size") return b.sizeBytes - a.sizeBytes;
      return b.modifiedAt.localeCompare(a.modifiedAt);
    });
  }, [items, accountFilter, isCategoryView, section, searchQuery, currentFolderId, sortBy]);

  const inspectedItem = items.find((i) => i.id === inspectedId) ?? null;

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredItems.length && filteredItems.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredItems.map((i) => i.id));
    }
  };

  const title = isCategoryView
    ? categoryLabels[section as FileCategory]
    : accountFilter
      ? accounts.find((a) => a.id === accountFilter)?.label ?? t.allFilesUnified
      : t.allFilesUnified;

  const submitRename = () => {
    if (renamingId && renameValue.trim()) {
      onRenameItem(renamingId, renameValue.trim());
    }
    setRenamingId(null);
    setRenameValue("");
  };

  const submitNewFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    const targetAcc = accountFilter ?? newFolderAccountId ?? accounts[0]?.id;
    if (targetAcc) {
      onCreateFolder(targetAcc, newFolderName.trim(), currentFolderId);
    }
    setNewFolderName("");
    setCreatingFolder(false);
  };

  const handleIncomingFiles = (incoming: File[]) => {
    if (incoming.length === 0 || accounts.length === 0) return;

    if (currentFolder) {
      void onUploadFiles(incoming, currentFolder.accountId, currentFolder.id);
      return;
    }

    if (accountFilter) {
      void onUploadFiles(incoming, accountFilter, currentFolderId);
      return;
    }

    if (accounts.length === 1) {
      void onUploadFiles(incoming, accounts[0].id, null);
      return;
    }

    setPendingUploadFiles(incoming);
  };

  return (
    <div
      className="relative flex flex-col gap-4"
      onDragOver={(e) => {
        if (accounts.length === 0) return;
        if (e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          setIsDraggingOver(true);
        }
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setIsDraggingOver(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingOver(false);
        const dropped = Array.from(e.dataTransfer.files);
        handleIncomingFiles(dropped);
      }}
    >
      {/* Drag & Drop Overlay */}
      {isDraggingOver && (
        <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-sky-950/70 backdrop-blur-sm">
          <div className="rounded-3xl border-2 border-dashed border-cyan-400 bg-[#0B1525]/95 px-10 py-8 text-center shadow-2xl">
            <CloudUpload className="mx-auto h-12 w-12 text-cyan-400" />
            <p className="mt-3 text-base font-semibold text-white">
              {t.dropFilesHereTitle}
            </p>
            <p className="mt-1 text-xs text-slate-300">{t.dropFilesHereDesc}</p>
          </div>
        </div>
      )}

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          const picked = Array.from(e.target.files ?? []);
          e.target.value = "";
          handleIncomingFiles(picked);
        }}
      />

      {/* Uploading Status Banner */}
      {isUploading && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-sky-500/30 bg-sky-500/10 px-4 py-2.5 text-xs text-sky-200">
          <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
          <span>{t.uploadingFilesBanner}</span>
        </div>
      )}

      {/* Header & Controls */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-800/90 bg-[#0B1320] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <button
              onClick={() => setCurrentFolderId(null)}
              className="font-semibold text-white hover:text-sky-400"
            >
              {title}
            </button>
            {currentFolder && !isCategoryView && (
              <>
                <ChevronRight className="h-4 w-4 text-slate-500" />
                <span className="font-medium text-sky-300">{currentFolder.name}</span>
              </>
            )}
            <span className="rounded-full bg-slate-800 px-2 py-0.5 text-xs text-slate-400">
              {filteredItems.length} {t.itemCount}
            </span>
          </div>
          <p className="text-xs text-slate-400">
            {isCategoryView ? t.explorerSubtitleCategory : t.explorerSubtitleFolder}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {accounts.length > 0 && (
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" />
              {t.uploadFileBtn}
            </button>
          )}

          {!isCategoryView && accounts.length > 0 && (
            <button
              onClick={() => setCreatingFolder((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/70 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-sky-500/40 hover:text-white"
            >
              <FolderPlus className="h-3.5 w-3.5 text-sky-400" />
              {t.newFolderBtn}
            </button>
          )}

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 outline-none focus:border-sky-500"
          >
            <option value="modified">{t.sortNewest}</option>
            <option value="size">{t.sortLargest}</option>
            <option value="name">{t.sortNameAZ}</option>
          </select>

          <div className="flex items-center rounded-xl border border-slate-700 bg-slate-900 p-0.5">
            <button
              onClick={() => setViewMode("list")}
              className={`rounded-lg p-1.5 ${
                viewMode === "list"
                  ? "bg-sky-500/20 text-sky-300"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <List className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setViewMode("grid")}
              className={`rounded-lg p-1.5 ${
                viewMode === "grid"
                  ? "bg-sky-500/20 text-sky-300"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Inline Target Account Picker for Dropped Files when All Accounts selected */}
      {pendingUploadFiles.length > 0 && (
        <div className="rounded-2xl border border-sky-500/40 bg-[#0D1A2E] p-4 shadow-xl">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-white">
              {t.chooseUploadTargetTitle} ({pendingUploadFiles.length} {t.itemCount})
            </p>
            <button
              onClick={() => setPendingUploadFiles([])}
              className="rounded-lg p-1 text-slate-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {accounts.map((acc) => (
              <button
                key={acc.id}
                onClick={() => {
                  const files = pendingUploadFiles;
                  setPendingUploadFiles([]);
                  void onUploadFiles(files, acc.id, null);
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-sky-500/50 hover:bg-sky-500/15 hover:text-white"
              >
                <ProviderIcon provider={acc.provider} size="sm" />
                <span>{acc.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Inline Create Folder Bar */}
      {creatingFolder && (
        <form
          onSubmit={submitNewFolder}
          className="flex flex-wrap items-center gap-2 rounded-2xl border border-sky-500/30 bg-sky-500/5 p-3"
        >
          <FolderPlus className="h-4 w-4 text-sky-400" />
          <input
            type="text"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            placeholder={t.newFolderPlaceholder}
            className="min-w-48 flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none focus:border-sky-500"
            autoFocus
          />
          {!accountFilter && (
            <select
              value={newFolderAccountId || accounts[0]?.id || ""}
              onChange={(e) => setNewFolderAccountId(e.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 outline-none"
            >
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.label}
                </option>
              ))}
            </select>
          )}
          <button
            type="submit"
            className="rounded-xl bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400"
          >
            {t.createFolderBtn}
          </button>
          <button
            type="button"
            onClick={() => setCreatingFolder(false)}
            className="rounded-xl px-2.5 py-1.5 text-xs text-slate-400 hover:text-white"
          >
            {t.cancelBtn}
          </button>
        </form>
      )}

      {/* Account Filter Chips */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => {
            onChangeAccountFilter(null);
            setCurrentFolderId(null);
          }}
          className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
            accountFilter === null
              ? "border-sky-500/50 bg-sky-500/15 text-sky-300"
              : "border-slate-800 bg-slate-900/70 text-slate-400 hover:text-white"
          }`}
        >
          {t.allAccountsChip}
        </button>
        {accounts.map((acc) => (
          <button
            key={acc.id}
            onClick={() => {
              onChangeAccountFilter(acc.id);
              setCurrentFolderId(null);
            }}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
              accountFilter === acc.id
                ? "border-sky-500/50 bg-sky-500/15 text-sky-300"
                : "border-slate-800 bg-slate-900/70 text-slate-400 hover:text-white"
            }`}
          >
            {acc.label}
          </button>
        ))}
      </div>

      {/* Main Content + Optional Inspector */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className={inspectedItem ? "lg:col-span-8" : "lg:col-span-12"}>
          {filteredItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-[#0B1320]/60 py-16 text-center">
              <Folder className="h-10 w-10 text-slate-600" />
              <p className="mt-3 text-sm font-medium text-slate-300">{t.noFilesTitle}</p>
              <p className="mt-1 text-xs text-slate-500">{t.noFilesSubtitle}</p>
            </div>
          ) : viewMode === "list" ? (
            <div className="overflow-hidden rounded-2xl border border-slate-800/90 bg-[#0B1320]">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-800 bg-slate-900/60 text-slate-400">
                    <tr>
                      <th className="w-10 px-4 py-3">
                        <input
                          type="checkbox"
                          checked={
                            filteredItems.length > 0 &&
                            selectedIds.length === filteredItems.length
                          }
                          onChange={toggleSelectAll}
                          className="h-3.5 w-3.5 rounded border-slate-600 bg-slate-800 accent-sky-500"
                        />
                      </th>
                      <th className="px-3 py-3 font-medium">{t.colName}</th>
                      <th className="px-3 py-3 font-medium">{t.colCloudSource}</th>
                      <th className="px-3 py-3 font-medium">{t.colSize}</th>
                      <th className="hidden px-3 py-3 font-medium sm:table-cell">
                        {t.colModified}
                      </th>
                      <th className="px-4 py-3 text-right font-medium">{t.colActions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {filteredItems.map((item) => {
                      const acc = accounts.find((a) => a.id === item.accountId);
                      const isSelected = selectedIds.includes(item.id);
                      const isRenaming = renamingId === item.id;

                      return (
                        <tr
                          key={item.id}
                          className={`transition ${
                            isSelected ? "bg-sky-500/10" : "hover:bg-slate-800/35"
                          }`}
                        >
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelect(item.id)}
                              className="h-3.5 w-3.5 rounded border-slate-600 bg-slate-800 accent-sky-500"
                            />
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex items-center gap-3">
                              <ItemIcon item={item} />
                              {isRenaming ? (
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="text"
                                    value={renameValue}
                                    onChange={(e) => setRenameValue(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") submitRename();
                                      if (e.key === "Escape") setRenamingId(null);
                                    }}
                                    className="rounded-lg border border-sky-500 bg-slate-900 px-2 py-1 text-xs text-white outline-none"
                                    autoFocus
                                  />
                                  <button
                                    onClick={submitRename}
                                    className="rounded-lg bg-sky-500 p-1 text-slate-950"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={() => {
                                    if (item.isFolder) {
                                      setCurrentFolderId(item.id);
                                      setSelectedIds([]);
                                    } else {
                                      setInspectedId(item.id);
                                    }
                                  }}
                                  className="min-w-0 text-left"
                                >
                                  <p className="truncate font-medium text-slate-100 hover:text-sky-300">
                                    {item.name}
                                  </p>
                                  <p className="truncate text-[11px] text-slate-500">{item.path}</p>
                                </button>
                              )}
                            </div>
                          </td>
                          <td className="px-3 py-3">
                            <ProviderBadge provider={item.provider} label={acc?.label} />
                          </td>
                          <td className="px-3 py-3 font-mono text-slate-300">
                            {item.isFolder ? t.folderLabel : formatBytes(item.sizeBytes)}
                          </td>
                          <td className="hidden px-3 py-3 text-slate-400 sm:table-cell">
                            {item.modifiedAt}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              {!item.isFolder && item.category === "photo" && (
                                <button
                                  onClick={() => setPreviewItem(item)}
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-teal-500/15 hover:text-teal-300"
                                  title={t.previewImageBtn}
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                </button>
                              )}
                              {!item.isFolder && (
                                <a
                                  href={getDownloadUrl(item.id)}
                                  download={item.name}
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-emerald-500/15 hover:text-emerald-300"
                                  title={t.downloadBtn}
                                >
                                  <Download className="h-3.5 w-3.5" />
                                </a>
                              )}
                              {!item.isFolder && (
                                <button
                                  onClick={() => onOpenTransfer([item.id])}
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-sky-500/15 hover:text-sky-300"
                                  title={t.moveCopyCrossCloud}
                                >
                                  <ArrowRightLeft className="h-3.5 w-3.5" />
                                </button>
                              )}
                              <button
                                onClick={() => setInspectedId(item.id)}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                                title={t.inspectorTitle}
                              >
                                <Info className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
              {filteredItems.map((item) => {
                const acc = accounts.find((a) => a.id === item.accountId);
                const isSelected = selectedIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className={`group rounded-2xl border p-4 transition ${
                      isSelected
                        ? "border-sky-500/50 bg-sky-500/10"
                        : "border-slate-800/90 bg-[#0B1320] hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 bg-slate-900">
                        <ItemIcon item={item} />
                      </div>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelect(item.id)}
                        className="h-4 w-4 rounded border-slate-600 bg-slate-800 accent-sky-500"
                      />
                    </div>
                    <button
                      onClick={() => {
                        if (item.isFolder) {
                          setCurrentFolderId(item.id);
                        } else if (item.category === "photo") {
                          setPreviewItem(item);
                        } else {
                          setInspectedId(item.id);
                        }
                      }}
                      className="mt-3 block w-full text-left"
                    >
                      <p className="truncate text-sm font-medium text-white group-hover:text-sky-300">
                        {item.name}
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-slate-400">
                        {item.isFolder ? t.folderLabel : formatBytes(item.sizeBytes)}
                      </p>
                    </button>
                    <div className="mt-3 flex items-center justify-between border-t border-slate-800/80 pt-2.5">
                      <ProviderBadge provider={item.provider} label={acc?.label} />
                      {!item.isFolder && (
                        <div className="flex items-center gap-1">
                          {item.category === "photo" && (
                            <button
                              onClick={() => setPreviewItem(item)}
                              className="rounded-lg p-1 text-slate-400 hover:bg-teal-500/15 hover:text-teal-300"
                              title={t.previewImageBtn}
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <a
                            href={getDownloadUrl(item.id)}
                            download={item.name}
                            className="rounded-lg p-1 text-slate-400 hover:bg-emerald-500/15 hover:text-emerald-300"
                            title={t.downloadBtn}
                          >
                            <Download className="h-3.5 w-3.5" />
                          </a>
                          <button
                            onClick={() => onOpenTransfer([item.id])}
                            className="rounded-lg p-1 text-slate-400 hover:bg-sky-500/15 hover:text-sky-300"
                            title={t.moveCopyCrossCloud}
                          >
                            <ArrowRightLeft className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* File Inspector Drawer */}
        {inspectedItem && (
          <aside className="rounded-2xl border border-slate-800/90 bg-[#0B1320] p-4 lg:col-span-4">
            <div className="flex items-start justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <ItemIcon item={inspectedItem} />
                <h3 className="text-sm font-semibold text-white">{t.inspectorTitle}</h3>
              </div>
              <button
                onClick={() => setInspectedId(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              {!inspectedItem.isFolder && inspectedItem.category === "photo" && (
                <div className="group relative overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
                  {previewErrorId === inspectedItem.id ? (
                    <div className="flex h-36 items-center justify-center px-3 text-center text-[11px] text-slate-500">
                      {t.imagePreviewUnavailable}
                    </div>
                  ) : (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={getDownloadUrl(inspectedItem.id, true)}
                        alt={inspectedItem.name}
                        onLoad={() => setPreviewLoadedId(inspectedItem.id)}
                        onError={() => setPreviewErrorId(inspectedItem.id)}
                        className="max-h-52 w-full object-contain bg-slate-950"
                      />
                      {previewLoadedId !== inspectedItem.id && (
                        <div className="py-2 text-center text-[11px] text-slate-500">
                          {t.imagePreviewLoading}
                        </div>
                      )}
                      <button
                        onClick={() => setPreviewItem(inspectedItem)}
                        className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-lg bg-black/70 px-2 py-1 text-[10px] font-medium text-white opacity-0 transition group-hover:opacity-100"
                      >
                        <Maximize2 className="h-3 w-3" />
                        {t.previewImageBtn}
                      </button>
                    </>
                  )}
                </div>
              )}

              <div>
                <p className="text-slate-500">{t.fieldName}</p>
                <p className="mt-0.5 break-all font-medium text-white">{inspectedItem.name}</p>
              </div>
              <div>
                <p className="text-slate-500">{t.fieldCloudAccount}</p>
                <div className="mt-1">
                  <ProviderBadge
                    provider={inspectedItem.provider}
                    label={accounts.find((a) => a.id === inspectedItem.accountId)?.label}
                  />
                </div>
              </div>
              <div>
                <p className="text-slate-500">{t.fieldPath}</p>
                <p className="mt-0.5 break-all font-mono text-[11px] text-slate-300">
                  {inspectedItem.path}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-slate-500">{t.fieldSize}</p>
                  <p className="mt-0.5 font-mono text-slate-200">
                    {inspectedItem.isFolder ? "-" : formatBytes(inspectedItem.sizeBytes)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">{t.fieldCategory}</p>
                  <p className="mt-0.5 text-slate-200">
                    {categoryLabels[inspectedItem.category]}
                  </p>
                </div>
              </div>
              <div>
                <p className="text-slate-500">{t.fieldMimeType}</p>
                <p className="mt-0.5 break-all font-mono text-[11px] text-slate-400">
                  {inspectedItem.mimeType}
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2 border-t border-slate-800 pt-4">
              {!inspectedItem.isFolder && (
                <a
                  href={getDownloadUrl(inspectedItem.id)}
                  download={inspectedItem.name}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25"
                >
                  <Download className="h-3.5 w-3.5" />
                  {t.downloadBtn}
                </a>
              )}
              {!inspectedItem.isFolder && (
                <button
                  onClick={() => onOpenTransfer([inspectedItem.id])}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
                >
                  <ArrowRightLeft className="h-3.5 w-3.5" />
                  {t.moveCopyCrossCloud}
                </button>
              )}
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    setRenamingId(inspectedItem.id);
                    setRenameValue(inspectedItem.name);
                  }}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/70 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  {t.renameBtn}
                </button>
                <button
                  onClick={() => {
                    onDeleteItems([inspectedItem.id]);
                    setInspectedId(null);
                  }}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {t.deleteBtn}
                </button>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Floating Bulk Selection Bar */}
      {selectedIds.length > 0 && (
        <div className="sticky bottom-4 z-20 mx-auto flex flex-wrap items-center gap-3 rounded-2xl border border-sky-500/40 bg-[#0D1A2E]/95 px-4 py-2.5 shadow-2xl shadow-black/50 backdrop-blur">
          <span className="text-xs font-semibold text-sky-300">
            {selectedIds.length} {t.itemsSelected}
          </span>
          <div className="h-4 w-px bg-slate-700" />
          <button
            onClick={() => {
              onOpenTransfer(selectedIds);
              setSelectedIds([]);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400"
          >
            <ArrowRightLeft className="h-3.5 w-3.5" />
            {t.moveCopyToAnotherCloud}
          </button>
          {selectedIds.length === 1 && (
            <button
              onClick={() => {
                const target = items.find((i) => i.id === selectedIds[0]);
                if (target) {
                  setRenamingId(target.id);
                  setRenameValue(target.name);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              <Pencil className="h-3.5 w-3.5" />
              {t.renameBtn}
            </button>
          )}
          <button
            onClick={() => {
              onDeleteItems(selectedIds);
              setSelectedIds([]);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/15 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/25"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {t.deleteBtn}
          </button>
          <button
            onClick={() => setSelectedIds([])}
            className="rounded-lg p-1 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Image Preview Lightbox Modal */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => setPreviewItem(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#0B1320] shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">
                  {previewItem.name}
                </p>
                <p className="text-[11px] text-slate-400">
                  {formatBytes(previewItem.sizeBytes)} • {previewItem.path}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <a
                  href={getDownloadUrl(previewItem.id)}
                  download={previewItem.name}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
                >
                  <Download className="h-3.5 w-3.5" />
                  {t.downloadBtn}
                </a>
                <button
                  onClick={() => setPreviewItem(null)}
                  className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-1 items-center justify-center overflow-auto bg-[#050A12] p-4">
              {previewErrorId === previewItem.id ? (
                <p className="py-12 text-xs text-slate-400">
                  {t.imagePreviewUnavailable}
                </p>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={getDownloadUrl(previewItem.id, true)}
                  alt={previewItem.name}
                  onError={() => setPreviewErrorId(previewItem.id)}
                  className="max-h-[72vh] w-auto rounded-lg object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
