import { getBootstrapData } from "@/lib/db/bootstrap";
import { isVaultUnlocked } from "@/lib/vault-auth";
import { SeaDashboard } from "@/components/SeaDashboard";
import { WelcomeAuthScreen } from "@/components/WelcomeAuthScreen";
import { CloudProvider } from "@/types/storage";

export const dynamic = "force-dynamic";

function asProvider(val?: string | string[]): CloudProvider | null {
  if (val === "gdrive" || val === "onedrive" || val === "dropbox") return val;
  return null;
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const initialData = getBootstrapData();
  const unlocked = await isVaultUnlocked();

  if (!unlocked) {
    return (
      <WelcomeAuthScreen
        initialLanguage={initialData.language}
        vaultMode={initialData.vaultMode}
        ownerName={initialData.ownerName}
      />
    );
  }

  const params = await searchParams;
  const rawError = typeof params.error === "string" ? params.error : null;

  return (
    <SeaDashboard
      initialData={initialData}
      initialOAuthNotice={{
        connected: asProvider(params.connected),
        error: rawError,
        provider: asProvider(params.provider),
      }}
    />
  );
}
