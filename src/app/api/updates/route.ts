import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { appSettings } from "@/lib/db/schema";
import { APP_VERSION } from "@/lib/version";

export const dynamic = "force-dynamic";

function normalizeVersion(raw: string): number[] {
  return raw
    .replace(/^v/i, "")
    .split("-")[0]
    .split(".")
    .map((n) => parseInt(n, 10) || 0);
}

function isNewerVersion(candidate: string, current: string): boolean {
  const a = normalizeVersion(candidate);
  const b = normalizeVersion(current);
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const va = a[i] ?? 0;
    const vb = b[i] ?? 0;
    if (va > vb) return true;
    if (va < vb) return false;
  }
  return false;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const db = getDb();

  const savedRow = db
    .select()
    .from(appSettings)
    .where(eq(appSettings.key, "github_repo"))
    .get();

  const repo = (
    searchParams.get("repo") ||
    savedRow?.value ||
    process.env.SEA_GITHUB_REPO ||
    "umarsandifajar/sea"
  )
    .trim()
    .replace(/^https?:\/\/github\.com\//i, "")
    .replace(/\.git$/i, "")
    .replace(/^\/+|\/+$/g, "");

  if (!repo || !repo.includes("/")) {
    return NextResponse.json({
      status: "unconfigured",
      currentVersion: APP_VERSION,
      githubRepo: repo,
      updateAvailable: false,
    });
  }

  try {
    const headers = {
      Accept: "application/vnd.github+json",
      "User-Agent": `SEA-Cloud-Ocean-Gateway/${APP_VERSION}`,
    };

    const releaseRes = await fetch(
      `https://api.github.com/repos/${repo}/releases/latest`,
      { headers, signal: AbortSignal.timeout(6000) }
    );

    if (releaseRes.ok) {
      const release = (await releaseRes.json()) as {
        tag_name?: string;
        html_url?: string;
        body?: string;
        published_at?: string;
      };
      const latestTag = (release.tag_name || "").replace(/^v/i, "");
      const updateAvailable = latestTag
        ? isNewerVersion(latestTag, APP_VERSION)
        : false;

      return NextResponse.json({
        status: updateAvailable ? "update_available" : "up_to_date",
        currentVersion: APP_VERSION,
        latestVersion: latestTag || APP_VERSION,
        githubRepo: repo,
        updateAvailable,
        releaseUrl: release.html_url || `https://github.com/${repo}/releases`,
        releaseNotes: (release.body || "").slice(0, 280),
        publishedAt: release.published_at || null,
      });
    }

    // Fallback to tags if no formal GitHub Release has been published yet
    if (releaseRes.status === 404) {
      const tagsRes = await fetch(
        `https://api.github.com/repos/${repo}/tags?per_page=1`,
        { headers, signal: AbortSignal.timeout(6000) }
      );
      if (tagsRes.ok) {
        const tags = (await tagsRes.json()) as Array<{ name: string }>;
        const latestTag = (tags[0]?.name || "").replace(/^v/i, "");
        const updateAvailable = latestTag
          ? isNewerVersion(latestTag, APP_VERSION)
          : false;
        return NextResponse.json({
          status: updateAvailable ? "update_available" : "up_to_date",
          currentVersion: APP_VERSION,
          latestVersion: latestTag || APP_VERSION,
          githubRepo: repo,
          updateAvailable,
          releaseUrl: `https://github.com/${repo}/releases`,
          releaseNotes: "",
          publishedAt: null,
        });
      }
    }

    return NextResponse.json({
      status: "error",
      currentVersion: APP_VERSION,
      githubRepo: repo,
      updateAvailable: false,
      error: `GitHub API returned ${releaseRes.status}`,
    });
  } catch (err) {
    return NextResponse.json({
      status: "error",
      currentVersion: APP_VERSION,
      githubRepo: repo,
      updateAvailable: false,
      error: err instanceof Error ? err.message : "Failed to check updates",
    });
  }
}
