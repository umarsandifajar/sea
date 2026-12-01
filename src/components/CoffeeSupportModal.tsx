"use client";

import React from "react";
import Image from "next/image";
import { X } from "lucide-react";

interface CoffeeSupportModalProps {
  open: boolean;
  onClose: () => void;
}

export function CoffeeSupportModal({ open, onClose }: CoffeeSupportModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-sm rounded-3xl border border-slate-800 bg-[#10131C] p-6 text-center shadow-2xl"
      >
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <h3 className="text-xl font-bold tracking-tight text-white">Support bestie</h3>
        <p className="mt-1.5 text-xs text-slate-400">
          Scan the QRIS with any banking or e-wallet app.
        </p>

        <div className="mt-4 flex justify-center">
          <Image
            src="/qris-support.png"
            alt="GoPay Merchant QRIS"
            width={461}
            height={658}
            unoptimized
            className="h-auto w-full max-w-[270px] rounded-2xl shadow-xl"
          />
        </div>

        <p className="mt-4 text-xs text-slate-300">
          Outside Indonesia? Donate via PayPal.
        </p>

        <a
          href="https://www.paypal.com/paypalme/sandianaremix"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 flex w-full items-center justify-center rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-indigo-400 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-sky-500/20 transition hover:brightness-110"
        >
          PayPal
        </a>
      </div>
    </div>
  );
}
