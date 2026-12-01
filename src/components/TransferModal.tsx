"use client";

import React, { useState } from "react";
import { ArrowRightLeft, Copy, MoveRight, X, FolderInput } from "lucide-react";
import { CloudAccount, StorageItem, TransferMode, formatBytes } from "@/types/storage";
import { Translations } from "@/lib/i18n";
import { ProviderBadge, ProviderIcon } from "./ProviderBadge";

interface TransferModalProps {
  t: Translations;
  open: boolean;
  itemsToTransfer: StorageItem[];
  accounts: CloudAccount[];
  onClose: () => void;
  onStartTransfer: (params: {
    mode: TransferMode;
    targetAccountId: string;
    targetPath: string;
  }) => void;
}

export function TransferModal({
  t,
  open,
  itemsToTransfer,
  accounts,
  onClose,
  onStartTransfer,
}: TransferModalProps) {
  const sourceAccId = itemsToTransfer[0]?.accountId ?? "";
  const defaultTarget =
    accounts.find((a) => a.id !== sourceAccId)?.id ?? accounts[0]?.id ?? "";

  const [mode, setMode] = useState<TransferMode>("move");
  const [targetAccountId, setTargetAccountId] = useState<string>(defaultTarget);
  const [targetPath, setTargetPath] = useState<string>("/SEA Imports");

  if (!open || itemsToTransfer.length === 0) return null;

  const totalBytes = itemsToTransfer.reduce((sum, i) => sum + i.sizeBytes, 0);
  const effectiveTargetId = accounts.some((a) => a.id === targetAccountId)
    ? targetAccountId
    : defaultTarget;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveTargetId) return;
    onStartTransfer({
      mode,
      targetAccountId: effectiveTargetId,
      targetPath: targetPath.trim() || "/",
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-[#0B1320] p-6 shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/10 text-sky-400">
              <ArrowRightLeft className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">{t.transferTitle}</h3>
              <p className="text-xs text-slate-400">
                {itemsToTransfer.length} {t.itemsSelectedSize} ({formatBytes(totalBytes)})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="max-h-28 space-y-1.5 overflow-y-auto rounded-xl border border-slate-800 bg-slate-900/60 p-3">
            {itemsToTransfer.map((item) => {
              const acc = accounts.find((a) => a.id === item.accountId);
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <span className="truncate text-slate-200">{item.name}</span>
                  <ProviderBadge provider={item.provider} label={acc?.label} />
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setMode("move")}
              className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition ${
                mode === "move"
                  ? "border-sky-500/50 bg-sky-500/15 text-white"
                  : "border-slate-800 bg-slate-900/50 text-slate-400 hover:border-slate-700"
              }`}
            >
              <MoveRight className="h-4 w-4 text-sky-400" />
              <div>
                <p className="text-xs font-semibold">{t.modeMoveTitle}</p>
                <p className="text-[11px] text-slate-400">{t.modeMoveDesc}</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMode("copy")}
              className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition ${
                mode === "copy"
                  ? "border-sky-500/50 bg-sky-500/15 text-white"
                  : "border-slate-800 bg-slate-900/50 text-slate-400 hover:border-slate-700"
              }`}
            >
              <Copy className="h-4 w-4 text-teal-400" />
              <div>
                <p className="text-xs font-semibold">{t.modeCopyTitle}</p>
                <p className="text-[11px] text-slate-400">{t.modeCopyDesc}</p>
              </div>
            </button>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-300">
              {t.selectTargetAccount}
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {accounts.map((acc) => {
                const free = Math.max(0, acc.totalBytes - acc.usedBytes);
                const selected = effectiveTargetId === acc.id;
                return (
                  <button
                    type="button"
                    key={acc.id}
                    onClick={() => setTargetAccountId(acc.id)}
                    className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition ${
                      selected
                        ? "border-sky-500/60 bg-sky-500/15"
                        : "border-slate-800 bg-slate-900/50 hover:border-slate-700"
                    }`}
                  >
                    <ProviderIcon provider={acc.provider} size="md" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-white">
                        {acc.label}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {t.remainingLabel} {formatBytes(free)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
              <FolderInput className="h-3.5 w-3.5 text-slate-400" />
              {t.targetFolderLabel}
            </label>
            <input
              type="text"
              value={targetPath}
              onChange={(e) => setTargetPath(e.target.value)}
              placeholder="/SEA Imports"
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-xs text-white outline-none focus:border-sky-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-xs font-medium text-slate-400 hover:text-white"
            >
              {t.cancelBtn}
            </button>
            <button
              type="submit"
              className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
            >
              {mode === "move" ? t.startMoveBtn : t.startCopyBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
