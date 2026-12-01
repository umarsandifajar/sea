"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  Waves,
} from "lucide-react";
import { CloudAccount, TransferJob, formatBytes } from "@/types/storage";
import { Translations } from "@/lib/i18n";
import { ProviderIcon } from "./ProviderBadge";

interface TransferTrayProps {
  t: Translations;
  jobs: TransferJob[];
  accounts: CloudAccount[];
  onClearCompleted: () => void;
}

export function TransferTray({
  t,
  jobs,
  accounts,
  onClearCompleted,
}: TransferTrayProps) {
  const activeCount = jobs.filter(
    (j) => j.status === "transferring" || j.status === "queued"
  ).length;

  // Collapsed by default unless user explicitly opens or an active transfer is running
  const [manualToggle, setManualToggle] = useState<boolean | null>(null);
  const isExpanded = manualToggle !== null ? manualToggle : activeCount > 0;

  if (jobs.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-40 w-80 overflow-hidden rounded-2xl border border-slate-700/80 bg-[#0B1525]/95 shadow-2xl shadow-black/60 backdrop-blur sm:w-96">
      <div
        onClick={() => setManualToggle(!isExpanded)}
        className="flex cursor-pointer items-center justify-between border-b border-slate-800 px-4 py-3 hover:bg-slate-800/40"
      >
        <div className="flex items-center gap-2">
          {activeCount > 0 ? (
            <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
          ) : (
            <Waves className="h-4 w-4 text-teal-400" />
          )}
          <span className="text-xs font-semibold text-white">
            {t.transferStreamTitle} (
            {activeCount > 0 ? `${activeCount} ${t.activeCountLabel}` : t.doneLabel})
          </span>
        </div>
        <div className="flex items-center gap-2">
          {jobs.some((j) => j.status === "completed") && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onClearCompleted();
              }}
              className="rounded-md px-1.5 py-0.5 text-[10px] text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              {t.clearCompletedBtn}
            </button>
          )}
          {isExpanded ? (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronUp className="h-4 w-4 text-slate-400" />
          )}
        </div>
      </div>

      {isExpanded && (
        <div className="max-h-64 divide-y divide-slate-800/80 overflow-y-auto">
          {jobs.map((job) => {
            const src = accounts.find((a) => a.id === job.sourceAccountId);
            const dst = accounts.find((a) => a.id === job.targetAccountId);
            const pct =
              job.totalBytes > 0
                ? Math.min(100, Math.round((job.transferredBytes / job.totalBytes) * 100))
                : 100;

            return (
              <div key={job.id} className="space-y-1.5 px-4 py-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate font-medium text-slate-100">{job.fileName}</p>
                  {job.status === "completed" ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  ) : (
                    <span className="font-mono text-[11px] text-sky-300">{pct}%</span>
                  )}
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    {src && <ProviderIcon provider={src.provider} size="sm" />}
                    <span className="max-w-20 truncate">{src?.label}</span>
                    <ArrowRight className="h-3 w-3 text-slate-500" />
                    {dst && <ProviderIcon provider={dst.provider} size="sm" />}
                    <span className="max-w-20 truncate">{dst?.label}</span>
                  </span>
                  <span className="text-[10px] uppercase text-slate-500">{job.mode}</span>
                </div>

                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      job.status === "completed" ? "bg-emerald-400" : "bg-sky-400"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <p className="text-[10px] text-slate-500">
                  {formatBytes(job.transferredBytes)} / {formatBytes(job.totalBytes)} •{" "}
                  {t.destinationLabel} {job.targetPath}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
