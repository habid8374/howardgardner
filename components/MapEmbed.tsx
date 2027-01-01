"use client";

import { useSyncExternalStore } from "react";
import { MapPin } from "@/components/iconos";
import { consent, parseConsent } from "@/lib/consent";

/* El mapa de Google pone cookies de terceros: solo se carga con permiso. */
export default function MapEmbed({
  src, title, blocked, loadLabel, place, address,
}: { src: string; title: string; blocked: string; loadLabel: string; place?: string; address?: string }) {
  const raw = useSyncExternalStore(consent.subscribe, consent.snapshot, () => "");
  const current = parseConsent(raw);

  if (current?.maps) {
    return <iframe src={src} title={title} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" className="absolute inset-0 h-full w-full border-0" />;
  }

  // Sin permiso: un mapa ilustrado (decorativo, no es la ubicación exacta) con la dirección real
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#efe9da]">
      <svg aria-hidden className="absolute inset-0 h-full w-full" viewBox="0 0 600 480" preserveAspectRatio="xMidYMid slice">
        <rect width="600" height="480" fill="#efe9da" />
        {/* manzanas */}
        <g fill="#e6dfcc">
          {Array.from({ length: 7 }).flatMap((_, r) =>
            Array.from({ length: 8 }).map((__, c) => (
              <rect key={`${r}-${c}`} x={c * 80 - 20 + (r % 2) * 14} y={r * 74 - 10} width={62} height={56} rx={6} />
            ))
          )}
        </g>
        {/* parque */}
        <rect x="374" y="64" width="124" height="112" rx="10" fill="#d7e3c6" />
        <circle cx="414" cy="104" r="10" fill="#c4d6ae" /><circle cx="452" cy="132" r="13" fill="#c4d6ae" /><circle cx="470" cy="92" r="8" fill="#c4d6ae" />
        {/* calles principales */}
        <path d="M-10 270 C 160 250, 330 300, 610 262" stroke="#fbf8f1" strokeWidth="18" fill="none" />
        <path d="M250 -10 C 236 160, 290 330, 262 490" stroke="#fbf8f1" strokeWidth="14" fill="none" />
        <path d="M-10 120 L 610 150" stroke="#fbf8f1" strokeWidth="8" fill="none" />
        <path d="M470 -10 L 440 490" stroke="#fbf8f1" strokeWidth="8" fill="none" />
        <path d="M-10 400 L 610 380" stroke="#fbf8f1" strokeWidth="8" fill="none" />
      </svg>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,transparent_0%,transparent_30%,rgba(239,233,218,0.85)_75%)]" />

      <div className="relative flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
        <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-ink text-gold shadow-[0_14px_30px_-12px_rgba(12,22,49,0.6)]">
          <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-ink/25 motion-reduce:hidden" />
          <MapPin size={28} aria-hidden />
        </span>
        {address && (
          <div className="rounded-2xl bg-paper/95 px-5 py-3 shadow-[0_10px_30px_-18px_rgba(12,22,49,0.5)]">
            {place && <p className="text-xs font-bold uppercase tracking-[0.14em] text-navy">{place}</p>}
            <p className="mt-0.5 font-[family-name:var(--font-display)] text-xl text-ink">{address}</p>
          </div>
        )}
        <button
          type="button"
          onClick={() => consent.set({ maps: true, stats: current?.stats ?? false })}
          className="btn btn-ghost on-light !min-h-11 bg-paper/80 !text-sm text-ink"
        >
          {loadLabel}
        </button>
        <p className="max-w-xs text-[0.8rem] leading-snug text-ink/70">{blocked}</p>
      </div>
    </div>
  );
}
