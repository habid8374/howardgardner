"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ChevronRight, MessageCircle, MessageSquareText, Phone, Search } from "@/components/iconos";
import { href, type Lang } from "@/lib/i18n";
import type { Dict, NavGroup } from "@/lib/dictionaries";
import { TEL_HREF, waLink } from "@/lib/site";
import { ICONS, ICONO_BASE } from "./MegaMenu";
import CieloHoy, { type CieloHoyText } from "./planetario/CieloHoy";

type T = Pick<Dict, "common" | "wa" | "search" | "mega">;
type MegaEntry = { title: string[]; lead: string; items: Record<string, string>; feature: { img: string } };

// Imagen de cada tarjeta
const IMG: Record<string, string> = {
  about: "/menu/visita.webp", learning: "/menu/oxford.webp", admissions: "/menu/proceso.webp",
  achievements: "/menu/aplus.webp", mural: "/mural/tablero-m.webp", planetarium: "/menu/planetario.webp", contact: "/menu/puertas.webp",
};
// Orden y tamaño: Admisiones y Reconocimientos ocupan todo el ancho
const ORDER = ["admissions", "about", "learning", "achievements", "mural", "contact", "planetarium"];
const WIDE = new Set(["admissions", "achievements", "planetarium"]);

export default function MenuMovil({ lang, t, nav, onNavigate, onSearch, langSwitch }: {
  lang: Lang; t: T; nav: NavGroup[]; onNavigate: () => void; onSearch: () => void; langSwitch: ReactNode;
}) {
  const [view, setView] = useState<string | null>(null);
  const [returned, setReturned] = useState(false);
  const backRef = useRef<HTMLButtonElement>(null);
  const lastTile = useRef<string | null>(null);
  const tiles = useRef<Record<string, HTMLElement | null>>({});
  const mm = t.mega.mobile;
  const megas = t.mega as unknown as Record<string, MegaEntry>;

  // Lleva el foco al botón «volver» al entrar y a la tarjeta al salir
  useEffect(() => {
    if (view) backRef.current?.focus();
    else if (lastTile.current) tiles.current[lastTile.current]?.focus();
  }, [view]);

  const groups = ORDER.map((p) => nav.find((g) => g.page === p)).filter(Boolean) as NavGroup[];
  const group = view ? nav.find((g) => g.page === view) : undefined;

  if (group) {
    const m = megas[group.page];
    return (
      <div className="mm-detail flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 overflow-y-auto pb-4">
          <button ref={backRef} type="button" onClick={() => { setReturned(true); setView(null); }}
            className="-ml-1 mb-3 inline-flex min-h-11 items-center gap-2 rounded-full pl-1 pr-3 text-[0.95rem] font-semibold text-white/80 active:text-white">
            <ArrowLeft size={19} aria-hidden /> {mm.back}
          </button>

          <div className="relative h-[150px] overflow-hidden rounded-[22px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={IMG[group.page]} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <span className="absolute inset-0 bg-gradient-to-t from-ink via-ink/60 to-ink/5" />
            <div className="absolute inset-x-0 bottom-0 p-4">
              <p className="text-[0.68rem] font-extrabold uppercase tracking-[0.18em] text-gold">{group.label}</p>
              {m && (
                <h2 className="mt-1 font-[family-name:var(--font-display)] text-[1.6rem] leading-[1.05] tracking-[-0.01em] text-white">
                  {m.title[0]}<em className="italic text-gold-soft">{m.title[1]}</em>
                </h2>
              )}
            </div>
          </div>
          {m && <p className="mt-3 text-[0.95rem] leading-relaxed text-white/70">{m.lead}</p>}
          {group.page === "planetarium" && (m as MegaEntry & { live?: CieloHoyText }).live && (
            <CieloHoy t={(m as MegaEntry & { live: CieloHoyText }).live} lang={lang} active variant="movil" />
          )}

          <ul className="mt-4 grid gap-2">
            {group.items.map((it) => {
              const Icon = ICONS[it.hash ?? ""] ?? ICONO_BASE;
              return (
                <li key={it.label}>
                  <Link href={href(lang, it.page, it.hash)} onClick={onNavigate}
                    className="flex min-h-[68px] items-center gap-3.5 rounded-2xl bg-white/[0.06] p-3 ring-1 ring-white/10 active:bg-white/[0.12]">
                    <span className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-white/[0.08] text-gold-soft ring-1 ring-white/15">
                      <Icon size={24} weight="duotone" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <b className="block text-[1rem] font-semibold leading-tight text-white">{it.label}</b>
                      {it.hash && m?.items[it.hash] && <small className="mt-0.5 block text-[0.82rem] leading-snug text-white/60">{m.items[it.hash]}</small>}
                    </span>
                    <ChevronRight size={18} aria-hidden className="flex-none text-white/40" />
                  </Link>
                </li>
              );
            })}
          </ul>

          {group.page === "contact" && (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <a href={TEL_HREF} className="btn btn-ghost !min-h-12 w-full"><Phone size={18} aria-hidden /> {mm.call}</a>
              <a href={waLink(t.wa.admissions)} target="_blank" rel="noopener noreferrer" className="btn !min-h-12 w-full bg-[#1f9d55] text-white">
                <MessageCircle size={18} aria-hidden /> {mm.whatsapp}
              </a>
            </div>
          )}

          <Link href={href(lang, group.page)} onClick={onNavigate}
            className="mt-4 inline-flex min-h-11 items-center gap-1.5 text-[0.95rem] font-bold text-gold">
            {mm.all} <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex min-h-0 flex-1 flex-col ${returned ? "mm-home" : ""}`}>
      <div className="min-h-0 flex-1 overflow-y-auto pb-4">
        <div className="flex gap-2">
          <button type="button" onClick={onSearch}
            className="flex min-h-12 flex-1 items-center gap-3 rounded-2xl border border-white/15 bg-white/[0.07] px-4 text-left text-[1rem] text-white/75">
            <Search size={20} className="text-gold" aria-hidden /> {t.search.button}
          </button>
          <div className="md:hidden">{langSwitch}</div>
        </div>

        <nav aria-label={lang === "es" ? "Menú" : "Menu"} className="mt-4">
          <ul className="grid grid-cols-2 gap-2.5">
            {groups.map((g, i) => {
              const wide = WIDE.has(g.page);
              const inner = (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={IMG[g.page]} alt="" loading="eager" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-active:scale-105" />
                  <span className="absolute inset-0 bg-gradient-to-t from-ink/95 via-ink/55 to-ink/0" />
                  {g.page === "admissions" && (
                    <span className="absolute left-3 top-3 rounded-full bg-gold px-2.5 py-1 text-[0.64rem] font-extrabold uppercase tracking-[0.1em] text-ink">2027</span>
                  )}
                  <span className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md">
                    {g.items.length ? <ChevronRight size={17} aria-hidden /> : <ArrowRight size={16} aria-hidden />}
                  </span>
                  <span className="absolute inset-x-0 bottom-0 p-3.5">
                    <b className={`block font-[family-name:var(--font-display)] font-medium leading-none text-white ${wide ? "text-[1.6rem]" : "text-[1.3rem] max-[359px]:text-[1.12rem]"}`}>{g.label}</b>
                    <small className="mt-1.5 block text-[0.76rem] leading-snug text-white/80">{mm.tiles[g.page as keyof typeof mm.tiles]}</small>
                  </span>
                </>
              );
              const cls = `mm-tile group relative block w-full overflow-hidden rounded-[22px] text-left ring-1 ring-white/10 ${wide ? "h-[128px] md:h-[190px]" : "h-[118px] md:h-[170px]"}`;
              return (
                <li key={g.page} className={wide ? "col-span-2" : undefined}>
                  {g.items.length ? (
                    <button type="button" ref={(el) => { tiles.current[g.page] = el; }} onClick={() => { lastTile.current = g.page; setView(g.page); }}
                      className={cls} style={{ animationDelay: `${60 + i * 45}ms` }}>
                      {inner}
                    </button>
                  ) : (
                    <Link href={href(lang, g.page)} onClick={onNavigate} className={cls} style={{ animationDelay: `${60 + i * 45}ms` }}>
                      {inner}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      <div className="grid flex-none grid-cols-[auto_1fr] gap-2 border-t md:hidden border-white/10 pt-3">
        <Link href={href(lang, "pqrsf")} onClick={onNavigate} className="btn !min-h-12 w-full border-[1.5px] border-gold !px-4 text-gold">
          <MessageSquareText size={18} aria-hidden /> {t.common.pqrsf}
        </Link>
        <Link href={href(lang, "admissions", "preinscripcion")} onClick={onNavigate} className="btn btn-primary !min-h-12 w-full !px-3 max-[359px]:!text-[0.88rem]">
          {t.common.enroll}
        </Link>
      </div>
    </div>
  );
}
