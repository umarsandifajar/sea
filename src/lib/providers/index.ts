import { CloudProvider } from "@/types/storage";
import { DropboxAdapter } from "./dropbox";
import { GoogleDriveAdapter } from "./gdrive";
import { OneDriveAdapter } from "./onedrive";
import { StorageProviderAdapter } from "./types";

const ADAPTERS: Record<CloudProvider, StorageProviderAdapter> = {
  gdrive: new GoogleDriveAdapter(),
  onedrive: new OneDriveAdapter(),
  dropbox: new DropboxAdapter(),
};

export function getProviderAdapter(provider: CloudProvider): StorageProviderAdapter {
  return ADAPTERS[provider];
}
