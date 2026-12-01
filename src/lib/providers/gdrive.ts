import { categorizeFile, extractExtension } from "@/lib/categorizer";
import { consumeStreamInChunks, DEFAULT_CHUNK_SIZE } from "./stream-utils";
import {
  ProviderQuota,
  ProviderTokens,
  ProviderUserInfo,
  RemoteFileEntry,
  StorageProviderAdapter,
} from "./types";

interface GDriveAboutResponse {
  user?: { emailAddress?: string; displayName?: string };
  storageQuota?: { limit?: string; usage?: string; usageInDrive?: string };
}

interface GDriveFileRaw {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  parents?: string[];
  webViewLink?: string;
}

const GOOGLE_EXPORT_MAP: Record<string, { mimeType: string; ext: string }> = {
  "application/vnd.google-apps.document": {
    mimeType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ext: "docx",
  },
  "application/vnd.google-apps.spreadsheet": {
    mimeType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ext: "xlsx",
  },
  "application/vnd.google-apps.presentation": {
    mimeType:
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ext: "pptx",
  },
};

function authHeader(tokens: ProviderTokens) {
  return { Authorization: `Bearer ${tokens.accessToken}` };
}

export class GoogleDriveAdapter implements StorageProviderAdapter {
  readonly provider = "gdrive" as const;

  async getUserInfo(tokens: ProviderTokens): Promise<ProviderUserInfo> {
    const res = await fetch(
      "https://www.googleapis.com/drive/v3/about?fields=user(emailAddress,displayName)",
      { headers: authHeader(tokens) }
    );
    if (!res.ok) {
      throw new Error(`Google Drive user info failed: ${await res.text()}`);
    }
    const data = (await res.json()) as GDriveAboutResponse;
    return {
      email: data.user?.emailAddress ?? "unknown@gmail.com",
      displayName: data.user?.displayName,
    };
  }

  async getQuota(tokens: ProviderTokens): Promise<ProviderQuota> {
    const res = await fetch(
      "https://www.googleapis.com/drive/v3/about?fields=storageQuota(limit,usage,usageInDrive)",
      { headers: authHeader(tokens) }
    );
    if (!res.ok) {
      throw new Error(`Google Drive quota failed: ${await res.text()}`);
    }
    const data = (await res.json()) as GDriveAboutResponse;
    const used = Number(data.storageQuota?.usage ?? data.storageQuota?.usageInDrive ?? 0);
    const total = Number(data.storageQuota?.limit ?? 0);
    return { usedBytes: used, totalBytes: total > 0 ? total : Math.max(used, 15 * 1024 ** 3) };
  }

  async listAllFiles(tokens: ProviderTokens): Promise<RemoteFileEntry[]> {
    const rawFiles: GDriveFileRaw[] = [];
    let pageToken: string | undefined;

    do {
      const url = new URL("https://www.googleapis.com/drive/v3/files");
      url.searchParams.set("pageSize", "1000");
      url.searchParams.set(
        "fields",
        "nextPageToken,files(id,name,mimeType,size,modifiedTime,parents,webViewLink)"
      );
      url.searchParams.set("q", "trashed = false");
      url.searchParams.set("includeItemsFromAllDrives", "true");
      url.searchParams.set("supportsAllDrives", "true");
      if (pageToken) url.searchParams.set("pageToken", pageToken);

      const res = await fetch(url.toString(), { headers: authHeader(tokens) });
      if (!res.ok) {
        throw new Error(`Google Drive list failed: ${await res.text()}`);
      }
      const data = (await res.json()) as {
        nextPageToken?: string;
        files?: GDriveFileRaw[];
      };
      if (data.files) rawFiles.push(...data.files);
      pageToken = data.nextPageToken;
    } while (pageToken);

    const byId = new Map<string, GDriveFileRaw>(rawFiles.map((f) => [f.id, f]));
    const pathCache = new Map<string, string>();

    const resolvePath = (id: string, depth = 0): string => {
      if (pathCache.has(id)) return pathCache.get(id)!;
      const item = byId.get(id);
      if (!item || depth > 25) return "";
      const parentId = item.parents?.[0];
      const parentPath = parentId && byId.has(parentId) ? resolvePath(parentId, depth + 1) : "";
      const fullPath = `${parentPath}/${item.name}`;
      pathCache.set(id, fullPath);
      return fullPath;
    };

    return rawFiles.map((f) => {
      const isFolder = f.mimeType === "application/vnd.google-apps.folder";
      const parentId = f.parents?.[0];
      const hasKnownParent = Boolean(parentId && byId.has(parentId));
      return {
        remoteId: f.id,
        name: f.name,
        path: resolvePath(f.id) || `/${f.name}`,
        parentRemoteId: hasKnownParent ? parentId! : null,
        isFolder,
        mimeType: f.mimeType,
        extension: isFolder ? "" : extractExtension(f.name),
        category: isFolder ? "other" : categorizeFile(f.name, f.mimeType),
        sizeBytes: isFolder ? 0 : Number(f.size ?? 0),
        modifiedAt: (f.modifiedTime ?? new Date().toISOString())
          .slice(0, 16)
          .replace("T", " "),
        webViewUrl: f.webViewLink,
      };
    });
  }

  async createFolder(
    tokens: ProviderTokens,
    parentRemoteId: string | null,
    name: string
  ): Promise<RemoteFileEntry> {
    const res = await fetch("https://www.googleapis.com/drive/v3/files", {
      method: "POST",
      headers: {
        ...authHeader(tokens),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name,
        mimeType: "application/vnd.google-apps.folder",
        ...(parentRemoteId ? { parents: [parentRemoteId] } : {}),
      }),
    });
    if (!res.ok) {
      throw new Error(`Google Drive createFolder failed: ${await res.text()}`);
    }
    const created = (await res.json()) as GDriveFileRaw;
    return {
      remoteId: created.id,
      name: created.name,
      path: `/${created.name}`,
      parentRemoteId,
      isFolder: true,
      mimeType: "application/vnd.google-apps.folder",
      extension: "",
      category: "other",
      sizeBytes: 0,
      modifiedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
    };
  }

  async renameItem(
    tokens: ProviderTokens,
    remoteId: string,
    newName: string
  ): Promise<void> {
    const res = await fetch(`https://www.googleapis.com/drive/v3/files/${remoteId}`, {
      method: "PATCH",
      headers: {
        ...authHeader(tokens),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name: newName }),
    });
    if (!res.ok) {
      throw new Error(`Google Drive rename failed: ${await res.text()}`);
    }
  }

  async deleteItem(tokens: ProviderTokens, remoteId: string): Promise<void> {
    const res = await fetch(`https://www.googleapis.com/drive/v3/files/${remoteId}`, {
      method: "DELETE",
      headers: authHeader(tokens),
    });
    if (!res.ok && res.status !== 404) {
      throw new Error(`Google Drive delete failed: ${await res.text()}`);
    }
  }

  async openDownloadStream(
    tokens: ProviderTokens,
    remoteId: string
  ): Promise<ReadableStream<Uint8Array>> {
    const metaRes = await fetch(
      `https://www.googleapis.com/drive/v3/files/${remoteId}?fields=mimeType`,
      { headers: authHeader(tokens) }
    );
    const meta = metaRes.ok ? ((await metaRes.json()) as { mimeType?: string }) : {};
    const exportTarget = meta.mimeType ? GOOGLE_EXPORT_MAP[meta.mimeType] : undefined;

    const downloadUrl = exportTarget
      ? `https://www.googleapis.com/drive/v3/files/${remoteId}/export?mimeType=${encodeURIComponent(exportTarget.mimeType)}`
      : `https://www.googleapis.com/drive/v3/files/${remoteId}?alt=media`;

    const res = await fetch(downloadUrl, { headers: authHeader(tokens) });
    if (!res.ok || !res.body) {
      throw new Error(`Google Drive download failed: ${await res.text()}`);
    }
    return res.body;
  }

  async uploadFromStream(
    tokens: ProviderTokens,
    _targetFolderPath: string,
    fileMeta: {
      name: string;
      mimeType: string;
      sizeBytes: number;
      parentRemoteId?: string | null;
    },
    stream: ReadableStream<Uint8Array>,
    onProgress?: (uploadedBytes: number) => void
  ): Promise<RemoteFileEntry> {
    const initRes = await fetch(
      "https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable",
      {
        method: "POST",
        headers: {
          ...authHeader(tokens),
          "Content-Type": "application/json; charset=UTF-8",
        },
        body: JSON.stringify({
          name: fileMeta.name,
          mimeType: fileMeta.mimeType || "application/octet-stream",
          ...(fileMeta.parentRemoteId ? { parents: [fileMeta.parentRemoteId] } : {}),
        }),
      }
    );

    const sessionUrl = initRes.headers.get("location");
    if (!initRes.ok || !sessionUrl) {
      throw new Error(`Google Drive upload init failed: ${await initRes.text()}`);
    }

    const totalSize = fileMeta.sizeBytes;
    const uploadState: { file: GDriveFileRaw | null } = { file: null };
    let finalBytes = 0;

    // 8 MB is a multiple of 256 KiB (required by Google Drive resumable chunking)
    await consumeStreamInChunks(stream, DEFAULT_CHUNK_SIZE, async (chunk, offset, isFinal) => {
      if (chunk.byteLength === 0 && offset > 0) return;
      const totalLabel = isFinal ? String(offset + chunk.byteLength) : totalSize > 0 ? String(totalSize) : "*";
      const end = chunk.byteLength > 0 ? offset + chunk.byteLength - 1 : 0;
      const headers: Record<string, string> = {
        "Content-Length": String(chunk.byteLength),
      };
      if (chunk.byteLength > 0) {
        headers["Content-Range"] = `bytes ${offset}-${end}/${totalLabel}`;
      }

      const putRes = await fetch(sessionUrl, {
        method: "PUT",
        headers,
        body: Buffer.from(chunk),
      });

      if (!putRes.ok && putRes.status !== 308) {
        throw new Error(`Google Drive chunk upload failed: ${await putRes.text()}`);
      }

      finalBytes = offset + chunk.byteLength;
      onProgress?.(finalBytes);
      if (putRes.status === 200 || putRes.status === 201) {
        uploadState.file = (await putRes.json()) as GDriveFileRaw;
      }
    });

    const uploaded = uploadState.file;
    const finalName = uploaded?.name ?? fileMeta.name;
    const finalMime = uploaded?.mimeType ?? fileMeta.mimeType;

    return {
      remoteId: uploaded?.id ?? `gd-${Date.now()}`,
      name: finalName,
      path: `/${finalName}`,
      parentRemoteId: null,
      isFolder: false,
      mimeType: finalMime,
      extension: extractExtension(finalName),
      category: categorizeFile(finalName, finalMime),
      sizeBytes: finalBytes || fileMeta.sizeBytes,
      modifiedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
    };
  }
}
