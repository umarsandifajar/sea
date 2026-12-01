import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SEA — Unified Cloud Storage Gateway",
  description:
    "Manage Google Drive, OneDrive, and Dropbox quotas, smart file categories, and cross-cloud transfers in one ocean.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased dark">
      <body className="min-h-full bg-[#050A12] text-slate-100">{children}</body>
    </html>
  );
}
