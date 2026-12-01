import { CloudProvider, FileCategory } from "@/types/storage";

export interface ProviderQuota {
  usedBytes: number;
  totalBytes: number;
}

export interface ProviderUserInfo {
  email: string;
  displayName?: string;
}

export interface RemoteFileEntry {
  remoteId: string;
  name: string;
  path: string;
  parentRemoteId: string | null;
  isFolder: boolean;
  mimeType: string;
  extension: string;
  category: FileCategory;
  sizeBytes: number;
  modifiedAt: string;
  webViewUrl?: string;
}

export interface ProviderTokens {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: number;
}

export interface StorageProviderAdapter {
  readonly provider: CloudProvider;
  getUserInfo(tokens: ProviderTokens): Promise<ProviderUserInfo>;
  getQuota(tokens: ProviderTokens): Promise<ProviderQuota>;
  listAllFiles(tokens: ProviderTokens): Promise<RemoteFileEntry[]>;
  createFolder(
    tokens: ProviderTokens,
    parentRemoteId: string | null,
    name: string
  ): Promise<RemoteFileEntry>;
  renameItem(
    tokens: ProviderTokens,
    remoteId: string,
    newName: string
  ): Promise<void>;
  deleteItem(tokens: ProviderTokens, remoteId: string): Promise<void>;
  openDownloadStream(
    tokens: ProviderTokens,
    remoteId: string
  ): Promise<ReadableStream<Uint8Array>>;
  uploadFromStream(
    tokens: ProviderTokens,
    targetFolderPath: string,
    fileMeta: {
      name: string;
      mimeType: string;
      sizeBytes: number;
      parentRemoteId?: string | null;
    },
    stream: ReadableStream<Uint8Array>,
    onProgress?: (uploadedBytes: number) => void
  ): Promise<RemoteFileEntry>;
}
