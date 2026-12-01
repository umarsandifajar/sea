import React from "react";
import { CloudProvider, PROVIDER_META } from "@/types/storage";

export function SeaLogo({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <div
      className={`${className} relative flex items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 via-sky-500 to-indigo-600 shadow-lg shadow-sky-500/25`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="w-5 h-5 text-white"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M2 12c2.2-2.4 4.3-2.4 6.5 0s4.3 2.4 6.5 0 4.3-2.4 7 0" />
        <path d="M2 17c2.2-2.4 4.3-2.4 6.5 0s4.3 2.4 6.5 0 4.3-2.4 7 0" opacity="0.7" />
        <path d="M5 7.5C7 5.5 9.5 5 12 5s5 .5 7 2.5" opacity="0.85" />
      </svg>
    </div>
  );
}

export function ProviderIcon({
  provider,
  size = "md",
}: {
  provider: CloudProvider;
  size?: "sm" | "md" | "lg";
}) {
  const sizeMap = {
    sm: "w-4 h-4",
    md: "w-5 h-5",
    lg: "w-7 h-7",
  }[size];

  if (provider === "gdrive") {
    return (
      <svg viewBox="0 0 24 24" className={sizeMap} fill="none">
        <path d="M8.5 3.5h7l6 10.5-3.5 6H6l-3.5-6 6-10.5Z" fill="none" />
        <path d="M8.5 3.5L2.5 14l3.5 6 6-10.5-3.5-6Z" fill="#0F9D58" />
        <path d="M15.5 3.5h-7L14.5 14h7l-6-10.5Z" fill="#F4B400" />
        <path d="M6 20h12l3.5-6h-12L6 20Z" fill="#4285F4" />
      </svg>
    );
  }

  if (provider === "onedrive") {
    return (
      <svg viewBox="0 0 24 24" className={sizeMap} fill="none">
        <path
          d="M9.5 18.5h8.2a3.8 3.8 0 0 0 .5-7.56A5.2 5.2 0 0 0 8.2 9.4 4.5 4.5 0 0 0 9.5 18.5Z"
          fill="#0078D4"
        />
        <path
          d="M6.8 18.5h10.9a3.8 3.8 0 0 0 1.3-7.37 4.8 4.8 0 0 0-8.1-2.53 4.2 4.2 0 0 0-4.1 9.9Z"
          fill="#28A8EA"
          opacity="0.88"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" className={sizeMap} fill="#0061FF">
      <path d="M7.5 3.5 2 7l5.5 3.5L13 7 7.5 3.5Zm9 0L11 7l5.5 3.5L22 7l-5.5-3.5ZM2 14l5.5 3.5L13 14l-5.5-3.5L2 14Zm14.5-3.5L11 14l5.5 3.5L22 14l-5.5-3.5ZM7.5 19l4.5 2.8L16.5 19l-4.5-2.8L7.5 19Z" />
    </svg>
  );
}

export function ProviderBadge({
  provider,
  label,
}: {
  provider: CloudProvider;
  label?: string;
}) {
  const meta = PROVIDER_META[provider];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.badgeBg}`}
    >
      <ProviderIcon provider={provider} size="sm" />
      <span>{label ?? meta.shortName}</span>
    </span>
  );
}
