import { categorizeFile, extractExtension } from "@/lib/categorizer";
import { consumeStreamInChunks, DEFAULT_CHUNK_SIZE } from "./stream-utils";
import {
  ProviderQuota,
  ProviderTokens,
  ProviderUserInfo,
  RemoteFileEntry,
  StorageProviderAdapter,
} from "./types";

interface OneDriveItemRaw {
  id: string;
  name: string;
  size?: number;
  lastModifiedDateTime?: string;
  webUrl?: string;
  deleted?: unknown;
  root?: unknown;
  folder?: { childCount?: number };
  file?: { mimeType?: string };
  parentReference?: { id?: string; path?: string };
}

function authHeader(tokens: ProviderTokens) {
  return { Authorization: `Bearer ${tokens.accessToken}` };
}

function stripDriveRootPrefix(parentPath?: string): string {
  if (!parentPath) return "";
  const idx = parentPath.indexOf("/drive/root:");
  if (idx >= 0) {
    return parentPath.slice(idx + "/drive/root:".length);
  }
  return "";
}

export class OneDriveAdapter implements StorageProviderAdapter {
  readonly provider = "onedrive" as const;

  async getUserInfo(tokens: ProviderTokens): Promise<ProviderUserInfo> {
    const res = await fetch("https://graph.microsoft.com/v1.0/me", {
      headers: authHeader(tokens),
    });
    if (!res.ok) {
      throw new Error(`OneDrive user info failed: ${await res.text()}`);
    }
    const data = (await res.json()) as {
      mail?: string;
      userPrincipalName?: string;
      displayName?: string;
    };
    return {
      email: data.mail ?? data.userPrincipalName ?? "unknown@outlook.com",
      displayName: data.displayName,
    };
  }

  async getQuota(tokens: ProviderTokens): Promise<ProviderQuota> {
    const res = await fetch("https://graph.microsoft.com/v1.0/me/drive", {
      headers: authHeader(tokens),
    });
    if (!res.ok) {
      throw new Error(`OneDrive quota failed: ${await res.text()}`);
    }
    const data = (await res.json()) as {
      quota?: { used?: number; total?: number };
    };
    const used = Number(data.quota?.used ?? 0);
    const total = Number(data.quota?.total ?? 0);
    return { usedBytes: used, totalBytes: total > 0 ? total : Math.max(used, 5 * 1024 ** 3) };
  }

  async listAllFiles(tokens: ProviderTokens): Promise<RemoteFileEntry[]> {
    const rawItems: OneDriveItemRaw[] = [];
    let nextUrl: string | undefined =
      "https://graph.microsoft.com/v1.0/me/drive/root/delta?$select=id,name,size,lastModifiedDateTime,parentReference,folder,file,webUrl,deleted,root";

    while (nextUrl) {
      const res = await fetch(nextUrl, { headers: authHeader(tokens) });
      if (!res.ok) {
        throw new Error(`OneDrive list failed: ${await res.text()}`);
      }
      const data = (await res.json()) as {
        value?: OneDriveItemRaw[];
        "@odata.nextLink"?: string;
      };
      if (data.value) rawItems.push(...data.value);
      nextUrl = data["@odata.nextLink"];
    }

    const activeItems = rawItems.filter((item) => !item.deleted && !item.root);
    const idSet = new Set(activeItems.map((i) => i.id));

    return activeItems.map((item) => {
      const isFolder = Boolean(item.folder);
      const mimeType = isFolder
        ? "inode/directory"
        : item.file?.mimeType ?? "application/octet-stream";
      const parentBase = stripDriveRootPrefix(item.parentReference?.path);
      const parentId = item.parentReference?.id;

      return {
        remoteId: item.id,
        name: item.name,
        path: `${parentBase}/${item.name}`,
        parentRemoteId: parentId && idSet.has(parentId) ? parentId : null,
        isFolder,
        mimeType,
        extension: isFolder ? "" : extractExtension(item.name),
        category: isFolder ? "other" : categorizeFile(item.name, mimeType),
        sizeBytes: isFolder ? 0 : Number(item.size ?? 0),
        modifiedAt: (item.lastModifiedDateTime ?? new Date().toISOString())
          .slice(0, 16)
          .replace("T", " "),
        webViewUrl: item.webUrl,
      };
    });
  }

  async createFolder(
    tokens: ProviderTokens,
    parentRemoteId: string | null,
    name: string
  ): Promise<RemoteFileEntry> {
    const endpoint = parentRemoteId
      ? `https://graph.microsoft.com/v1.0/me/drive/items/${parentRemoteId}/children`
      : "https://graph.microsoft.com/v1.0/me/drive/root/children";

    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        ...authHeader(tokens),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name,
        folder: {},
        "@microsoft.graph.conflictBehavior": "rename",
      }),
    });

    if (!res.ok) {
      throw new Error(`OneDrive createFolder failed: ${await res.text()}`);
    }

    const created = (await res.json()) as OneDriveItemRaw;
    return {
      remoteId: created.id,
      name: created.name,
      path: `${stripDriveRootPrefix(created.parentReference?.path)}/${created.name}`,
      parentRemoteId,
      isFolder: true,
      mimeType: "inode/directory",
      extension: "",
      category: "other",
      sizeBytes: 0,
      modifiedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
      webViewUrl: created.webUrl,
    };
  }

  async renameItem(
    tokens: ProviderTokens,
    remoteId: string,
    newName: string
  ): Promise<void> {
    const res = await fetch(
      `https://graph.microsoft.com/v1.0/me/drive/items/${remoteId}`,
      {
        method: "PATCH",
        headers: {
          ...authHeader(tokens),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: newName }),
      }
    );
    if (!res.ok) {
      throw new Error(`OneDrive rename failed: ${await res.text()}`);
    }
  }

  async deleteItem(tokens: ProviderTokens, remoteId: string): Promise<void> {
    const res = await fetch(
      `https://graph.microsoft.com/v1.0/me/drive/items/${remoteId}`,
      {
        method: "DELETE",
        headers: authHeader(tokens),
      }
    );
    if (!res.ok && res.status !== 404) {
      throw new Error(`OneDrive delete failed: ${await res.text()}`);
    }
  }

  async openDownloadStream(
    tokens: ProviderTokens,
    remoteId: string
  ): Promise<ReadableStream<Uint8Array>> {
    const res = await fetch(
      `https://graph.microsoft.com/v1.0/me/drive/items/${remoteId}/content`,
      { headers: authHeader(tokens) }
    );
    if (!res.ok || !res.body) {
      throw new Error(`OneDrive download failed: ${await res.text()}`);
    }
    return res.body;
  }

  async uploadFromStream(
    tokens: ProviderTokens,
    targetFolderPath: string,
    fileMeta: { name: string; mimeType: string; sizeBytes: number },
    stream: ReadableStream<Uint8Array>,
    onProgress?: (uploadedBytes: number) => void
  ): Promise<RemoteFileEntry> {
    const cleanFolder = targetFolderPath.replace(/^\/+|\/+$/g, "");
    const remotePath = cleanFolder ? `/${cleanFolder}/${fileMeta.name}` : `/${fileMeta.name}`;
    const encodedPath = remotePath
      .split("/")
      .map((seg) => encodeURIComponent(seg))
      .join("/");

    // Create upload session
    const sessionRes = await fetch(
      `https://graph.microsoft.com/v1.0/me/drive/root:${encodedPath}:/createUploadSession`,
      {
        method: "POST",
        headers: {
          ...authHeader(tokens),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          item: {
            "@microsoft.graph.conflictBehavior": "rename",
            name: fileMeta.name,
          },
        }),
      }
    );

    if (!sessionRes.ok) {
      throw new Error(`OneDrive upload session failed: ${await sessionRes.text()}`);
    }

    const { uploadUrl } = (await sessionRes.json()) as { uploadUrl: string };
    const totalBytes = Math.max(fileMeta.sizeBytes, 1);
    const uploadState: { item: OneDriveItemRaw | null } = { item: null };

    // 8 MB is a multiple of 320 KiB (required by OneDrive upload sessions)
    const oneDriveChunkSize = DEFAULT_CHUNK_SIZE;

    await consumeStreamInChunks(stream, oneDriveChunkSize, async (chunk, offset) => {
      if (chunk.byteLength === 0) return;
      const end = offset + chunk.byteLength - 1;
      const putRes = await fetch(uploadUrl, {
        method: "PUT",
        headers: {
          "Content-Length": String(chunk.byteLength),
          "Content-Range": `bytes ${offset}-${end}/${totalBytes}`,
        },
        body: Buffer.from(chunk),
      });

      if (!putRes.ok && putRes.status !== 202) {
        throw new Error(`OneDrive chunk upload failed: ${await putRes.text()}`);
      }

      onProgress?.(offset + chunk.byteLength);
      if (putRes.status === 200 || putRes.status === 201) {
        uploadState.item = (await putRes.json()) as OneDriveItemRaw;
      }
    });

    const lastItem = uploadState.item;

    return {
      remoteId: lastItem?.id ?? `od-${Date.now()}`,
      name: lastItem?.name ?? fileMeta.name,
      path: remotePath,
      parentRemoteId: null,
      isFolder: false,
      mimeType: fileMeta.mimeType,
      extension: extractExtension(fileMeta.name),
      category: categorizeFile(fileMeta.name, fileMeta.mimeType),
      sizeBytes: fileMeta.sizeBytes,
      modifiedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
      webViewUrl: lastItem?.webUrl,
    };
  }
}
