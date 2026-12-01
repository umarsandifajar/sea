export type CloudProvider = "gdrive" | "onedrive" | "dropbox";

export type FileCategory = "video" | "photo" | "doc" | "app" | "other";

export type NavSection =
  | "overview"
  | "all"
  | "video"
  | "photo"
  | "doc"
  | "app"
  | "other"
  | "settings";

export interface CloudAccount {
  id: string;
  provider: CloudProvider;
  label: string;
  email: string;
  usedBytes: number;
  totalBytes: number;
  status: "connected" | "syncing" | "needs_auth";
  lastSyncedAt: string;
  accentColor: string;
  isSample?: boolean;
}

export interface StorageItem {
  id: string;
  accountId: string;
  provider: CloudProvider;
  name: string;
  path: string;
  parentId: string | null;
  isFolder: boolean;
  mimeType: string;
  extension: string;
  category: FileCategory;
  sizeBytes: number;
  modifiedAt: string;
}

export type TransferMode = "copy" | "move";
export type TransferStatus = "queued" | "transferring" | "completed" | "failed";

export interface TransferJob {
  id: string;
  mode: TransferMode;
  itemIds: string[];
  fileName: string;
  itemCount: number;
  sourceAccountId: string;
  targetAccountId: string;
  targetPath: string;
  totalBytes: number;
  transferredBytes: number;
  status: TransferStatus;
  createdAt: string;
}

export interface ProviderConfigSummary {
  provider: CloudProvider;
  clientId: string;
  maskedSecret: string;
  configured: boolean;
  updatedAt: string;
}

export function formatBytes(bytes: number, decimals = 1): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const value = bytes / Math.pow(k, i);
  return `${value.toFixed(i >= 3 ? dm : 1)} ${sizes[i]}`;
}

export function formatRelativeSync(value: string, justNowText: string): string {
  if (!value) return justNowText;
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) return value;
  const diffSec = Math.max(0, Math.floor((Date.now() - parsed) / 1000));
  if (diffSec < 60) return justNowText;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  return new Date(parsed).toLocaleDateString();
}

export const CATEGORY_STYLE: Record<
  FileCategory,
  { colorClass: string; bgClass: string; barColor: string }
> = {
  video: {
    colorClass: "text-sky-400",
    bgClass: "bg-sky-500/15 border-sky-500/30",
    barColor: "#38bdf8",
  },
  photo: {
    colorClass: "text-teal-400",
    bgClass: "bg-teal-500/15 border-teal-500/30",
    barColor: "#2dd4bf",
  },
  doc: {
    colorClass: "text-amber-400",
    bgClass: "bg-amber-500/15 border-amber-500/30",
    barColor: "#fbbf24",
  },
  app: {
    colorClass: "text-violet-400",
    bgClass: "bg-violet-500/15 border-violet-500/30",
    barColor: "#a78bfa",
  },
  other: {
    colorClass: "text-slate-400",
    bgClass: "bg-slate-500/15 border-slate-500/30",
    barColor: "#94a3b8",
  },
};

export const PROVIDER_META: Record<
  CloudProvider,
  { name: string; shortName: string; color: string; badgeBg: string; description: string }
> = {
  gdrive: {
    name: "Google Drive",
    shortName: "GDrive",
    color: "#3b82f6",
    badgeBg: "bg-blue-500/15 text-blue-400 border-blue-500/30",
    description: "Drive API v3 + OAuth 2.0",
  },
  onedrive: {
    name: "OneDrive",
    shortName: "OneDrive",
    color: "#0ea5e9",
    badgeBg: "bg-sky-500/15 text-sky-400 border-sky-500/30",
    description: "Microsoft Graph API + OAuth 2.0",
  },
  dropbox: {
    name: "Dropbox",
    shortName: "Dropbox",
    color: "#6366f1",
    badgeBg: "bg-indigo-500/15 text-indigo-400 border-indigo-500/30",
    description: "Dropbox API v2 + OAuth 2.0",
  },
};
