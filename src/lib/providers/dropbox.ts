import { categorizeFile, extractExtension } from "@/lib/categorizer";
import { consumeStreamInChunks, DEFAULT_CHUNK_SIZE } from "./stream-utils";
import {
  ProviderQuota,
  ProviderTokens,
  ProviderUserInfo,
  RemoteFileEntry,
  StorageProviderAdapter,
} from "./types";

interface DropboxEntryRaw {
  ".tag": "file" | "folder" | "deleted";
  id: string;
  name: string;
  path_lower?: string;
  path_display?: string;
  size?: number;
  server_modified?: string;
}

function authHeader(tokens: ProviderTokens) {
  return { Authorization: `Bearer ${tokens.accessToken}` };
}

export class DropboxAdapter implements StorageProviderAdapter {
  readonly provider = "dropbox" as const;

  async getUserInfo(tokens: ProviderTokens): Promise<ProviderUserInfo> {
    const res = await fetch("https://api.dropboxapi.com/2/users/get_current_account", {
      method: "POST",
      headers: authHeader(tokens),
    });
    if (!res.ok) {
      throw new Error(`Dropbox user info failed: ${await res.text()}`);
    }
    const data = (await res.json()) as {
      email?: string;
      name?: { display_name?: string };
    };
    return {
      email: data.email ?? "unknown@dropbox.local",
      displayName: data.name?.display_name,
    };
  }

  async getQuota(tokens: ProviderTokens): Promise<ProviderQuota> {
    const res = await fetch("https://api.dropboxapi.com/2/users/get_space_usage", {
      method: "POST",
      headers: authHeader(tokens),
    });
    if (!res.ok) {
      throw new Error(`Dropbox quota failed: ${await res.text()}`);
    }
    const data = (await res.json()) as {
      used?: number;
      allocation?: { allocated?: number };
    };
    const used = Number(data.used ?? 0);
    const total = Number(data.allocation?.allocated ?? 0);
    return { usedBytes: used, totalBytes: total > 0 ? total : Math.max(used, 2 * 1024 ** 3) };
  }

  async listAllFiles(tokens: ProviderTokens): Promise<RemoteFileEntry[]> {
    const entries: DropboxEntryRaw[] = [];

    const firstRes = await fetch("https://api.dropboxapi.com/2/files/list_folder", {
      method: "POST",
      headers: {
        ...authHeader(tokens),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        path: "",
        recursive: true,
        include_deleted: false,
        limit: 2000,
      }),
    });

    if (!firstRes.ok) {
      throw new Error(`Dropbox list failed: ${await firstRes.text()}`);
    }

    let page = (await firstRes.json()) as {
      entries: DropboxEntryRaw[];
      cursor: string;
      has_more: boolean;
    };
    entries.push(...page.entries);

    while (page.has_more) {
      const nextRes = await fetch(
        "https://api.dropboxapi.com/2/files/list_folder/continue",
        {
          method: "POST",
          headers: {
            ...authHeader(tokens),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ cursor: page.cursor }),
        }
      );
      if (!nextRes.ok) {
        throw new Error(`Dropbox list continue failed: ${await nextRes.text()}`);
      }
      page = (await nextRes.json()) as typeof page;
      entries.push(...page.entries);
    }

    const folderIdByLowerPath = new Map<string, string>();
    for (const e of entries) {
      if (e[".tag"] === "folder" && e.path_lower) {
        folderIdByLowerPath.set(e.path_lower, e.id);
      }
    }

    return entries
      .filter((e) => e[".tag"] === "file" || e[".tag"] === "folder")
      .map((e) => {
        const isFolder = e[".tag"] === "folder";
        const displayPath = e.path_display ?? `/${e.name}`;
        const lowerPath = e.path_lower ?? displayPath.toLowerCase();
        const lastSlash = lowerPath.lastIndexOf("/");
        const parentLower = lastSlash > 0 ? lowerPath.slice(0, lastSlash) : "";
        const parentId = parentLower ? folderIdByLowerPath.get(parentLower) ?? null : null;

        return {
          remoteId: e.id,
          name: e.name,
          path: displayPath,
          parentRemoteId: parentId,
          isFolder,
          mimeType: isFolder ? "inode/directory" : "application/octet-stream",
          extension: isFolder ? "" : extractExtension(e.name),
          category: isFolder ? "other" : categorizeFile(e.name),
          sizeBytes: isFolder ? 0 : Number(e.size ?? 0),
          modifiedAt: (e.server_modified ?? new Date().toISOString())
            .slice(0, 16)
            .replace("T", " "),
        };
      });
  }

  async createFolder(
    tokens: ProviderTokens,
    parentRemoteId: string | null,
    name: string
  ): Promise<RemoteFileEntry> {
    let basePath = "";
    if (parentRemoteId) {
      const metaRes = await fetch("https://api.dropboxapi.com/2/files/get_metadata", {
        method: "POST",
        headers: {
          ...authHeader(tokens),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ path: parentRemoteId }),
      });
      if (metaRes.ok) {
        const meta = (await metaRes.json()) as DropboxEntryRaw;
        basePath = meta.path_display ?? "";
      }
    }

    const res = await fetch("https://api.dropboxapi.com/2/files/create_folder_v2", {
      method: "POST",
      headers: {
        ...authHeader(tokens),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        path: `${basePath}/${name}`,
        autorename: true,
      }),
    });

    if (!res.ok) {
      throw new Error(`Dropbox createFolder failed: ${await res.text()}`);
    }

    const data = (await res.json()) as { metadata: DropboxEntryRaw };
    return {
      remoteId: data.metadata.id,
      name: data.metadata.name,
      path: data.metadata.path_display ?? `/${name}`,
      parentRemoteId,
      isFolder: true,
      mimeType: "inode/directory",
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
    const metaRes = await fetch("https://api.dropboxapi.com/2/files/get_metadata", {
      method: "POST",
      headers: {
        ...authHeader(tokens),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ path: remoteId }),
    });
    if (!metaRes.ok) {
      throw new Error(`Dropbox metadata lookup failed: ${await metaRes.text()}`);
    }
    const meta = (await metaRes.json()) as DropboxEntryRaw;
    const currentPath = meta.path_display ?? `/${meta.name}`;
    const parentDir = currentPath.slice(0, currentPath.lastIndexOf("/"));

    const moveRes = await fetch("https://api.dropboxapi.com/2/files/move_v2", {
      method: "POST",
      headers: {
        ...authHeader(tokens),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from_path: currentPath,
        to_path: `${parentDir}/${newName}`,
        autorename: true,
      }),
    });
    if (!moveRes.ok) {
      throw new Error(`Dropbox rename failed: ${await moveRes.text()}`);
    }
  }

  async deleteItem(tokens: ProviderTokens, remoteId: string): Promise<void> {
    const res = await fetch("https://api.dropboxapi.com/2/files/delete_v2", {
      method: "POST",
      headers: {
        ...authHeader(tokens),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ path: remoteId }),
    });
    if (!res.ok) {
      const txt = await res.text();
      if (!txt.includes("not_found")) {
        throw new Error(`Dropbox delete failed: ${txt}`);
      }
    }
  }

  async openDownloadStream(
    tokens: ProviderTokens,
    remoteId: string
  ): Promise<ReadableStream<Uint8Array>> {
    const res = await fetch("https://content.dropboxapi.com/2/files/download", {
      method: "POST",
      headers: {
        ...authHeader(tokens),
        "Dropbox-API-Arg": JSON.stringify({ path: remoteId }),
      },
    });
    if (!res.ok || !res.body) {
      throw new Error(`Dropbox download failed: ${await res.text()}`);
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
    const cleanFolder = targetFolderPath.replace(/\/+$/, "");
    const targetPath = `${cleanFolder || ""}/${fileMeta.name}`;

    const startRes = await fetch(
      "https://content.dropboxapi.com/2/files/upload_session/start",
      {
        method: "POST",
        headers: {
          ...authHeader(tokens),
          "Content-Type": "application/octet-stream",
          "Dropbox-API-Arg": JSON.stringify({ close: false }),
        },
        body: Buffer.alloc(0),
      }
    );
    if (!startRes.ok) {
      throw new Error(`Dropbox upload session start failed: ${await startRes.text()}`);
    }
    const { session_id: sessionId } = (await startRes.json()) as {
      session_id: string;
    };

    const totalUploaded = await consumeStreamInChunks(
      stream,
      DEFAULT_CHUNK_SIZE,
      async (chunk, offset) => {
        if (chunk.byteLength === 0) return;
        const appendRes = await fetch(
          "https://content.dropboxapi.com/2/files/upload_session/append_v2",
          {
            method: "POST",
            headers: {
              ...authHeader(tokens),
              "Content-Type": "application/octet-stream",
              "Dropbox-API-Arg": JSON.stringify({
                cursor: { session_id: sessionId, offset },
                close: false,
              }),
            },
            body: Buffer.from(chunk),
          }
        );
        if (!appendRes.ok) {
          throw new Error(`Dropbox chunk append failed: ${await appendRes.text()}`);
        }
        onProgress?.(offset + chunk.byteLength);
      }
    );

    const finishRes = await fetch(
      "https://content.dropboxapi.com/2/files/upload_session/finish",
      {
        method: "POST",
        headers: {
          ...authHeader(tokens),
          "Content-Type": "application/octet-stream",
          "Dropbox-API-Arg": JSON.stringify({
            cursor: { session_id: sessionId, offset: totalUploaded },
            commit: { path: targetPath, mode: "add", autorename: true },
          }),
        },
        body: Buffer.alloc(0),
      }
    );
    if (!finishRes.ok) {
      throw new Error(`Dropbox upload finish failed: ${await finishRes.text()}`);
    }

    const uploaded = (await finishRes.json()) as DropboxEntryRaw;
    return {
      remoteId: uploaded.id,
      name: uploaded.name,
      path: uploaded.path_display ?? targetPath,
      parentRemoteId: null,
      isFolder: false,
      mimeType: fileMeta.mimeType,
      extension: extractExtension(uploaded.name),
      category: categorizeFile(uploaded.name, fileMeta.mimeType),
      sizeBytes: uploaded.size ?? totalUploaded,
      modifiedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
    };
  }
}
