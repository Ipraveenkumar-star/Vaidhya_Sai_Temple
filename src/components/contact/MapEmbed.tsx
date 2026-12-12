"use client";

import { useState } from "react";

/** Privacy-friendly map: Google is contacted only after the visitor presses the button. */
export function MapEmbed({ query, showLabel, privacy, frameTitle }: { query: string; showLabel: string; privacy: string; frameTitle: string }) {
  const [shown, setShown] = useState(false);
  if (!shown) {
    return (
      <div className="flex aspect-[16/9] flex-col items-center justify-center gap-3 rounded-xl border border-gold/50 bg-cream p-6 text-center">
        <button type="button" onClick={() => setShown(true)} className="rounded-full bg-maroon px-6 py-3 font-semibold text-ivory hover:bg-maroon-deep">
          {showLabel}
        </button>
        <p className="max-w-md text-sm text-ink-soft">{privacy}</p>
      </div>
    );
  }
  return (
    <iframe
      title={frameTitle}
      src={`https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`}
      className="aspect-[16/9] w-full rounded-xl border border-gold/50"
      loading="lazy"
      referrerPolicy="no-referrer-when-downgrade"
    />
  );
}
