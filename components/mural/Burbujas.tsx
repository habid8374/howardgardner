"use client";

// Burbujas de historias (como en Instagram): una por categoría con fotos. Anillo de colores si hay
// fotos que este navegador aún no ha visto, gris si ya las vio, y la marca «Nuevo» si son de esta semana.
import { useMemo, useSyncExternalStore } from "react";
import type { Dict } from "@/lib/dictionaries";
import { KIND_STYLE } from "./estilos";
import { seenStore, type StoryGroup } from "./historias";

export default function Burbujas({ groups, t, today, onOpen, className = "" }: {
  groups: StoryGroup[]; t: Dict["mural"]; today: string; onOpen: (g: number) => void; className?: string;
}) {
  const raw = useSyncExternalStore(seenStore.subscribe, seenStore.get, seenStore.server);
  const seen = useMemo(() => new Set(raw.split(",").filter(Boolean)), [raw]);
  if (!groups.length) return null;
  const week = Date.parse(today) - 7 * 86400000;
  return (
    <ul aria-label={t.storiesLabel} className={`-mx-4 flex gap-4 overflow-x-auto px-4 pb-2 pt-1 [scrollbar-width:none] sm:gap-5 ${className}`}>
      {groups.map((g, i) => {
        const done = g.postIds.every((id) => seen.has(id));
        const fresh = !done && Date.parse(g.latest) >= week;
        const k = KIND_STYLE[g.kind];
        return (
          <li key={g.kind} className="flex-none">
            <button type="button" onClick={() => onOpen(i)} className="group flex w-[76px] flex-col items-center text-center sm:w-[88px]"
              aria-label={`${t.kindsPlural[g.kind]} · ${t.photos.replace("{n}", String(g.slides.length))}${fresh ? ` · ${t.newBadge}` : ""}`}>
              <span className="relative block h-[76px] w-[76px] rounded-full p-[3px] transition-transform group-hover:scale-105 sm:h-[88px] sm:w-[88px]"
                style={{ background: done ? "#d9d3c4" : `conic-gradient(from 200deg, #e3b23c, #c4552f, #7650c9, ${k.color}, #e3b23c)` }}>
                <span className="block h-full w-full overflow-hidden rounded-full border-[3px] border-white bg-paper-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={g.cover.thumb} alt="" loading="lazy" className="h-full w-full object-cover" />
                </span>
                {fresh && (
                  <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-full border-2 border-white bg-[#c4552f] px-2 py-px text-[9px] font-extrabold uppercase tracking-[0.08em] text-white">{t.newBadge}</span>
                )}
              </span>
              <span className="mt-2 text-[12px] font-bold leading-tight text-ink sm:text-[13px]">{t.kindsPlural[g.kind]}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
