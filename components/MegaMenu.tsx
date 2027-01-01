"use client";

// Megamenú «vitrina»: al abrir una sección del menú baja un panel de tres partes:
// una presentación (título, frase y cifras o el camino de edades), las opciones con ícono y descripción,
// y un destacado con ilustración más el próximo evento del mural (se actualiza solo).
import Link from "next/link";
import {
  ArrowRight, Brain, Building2, CalendarDays, ClipboardList, FileQuestion, GraduationCap, Languages,
  Layers, MapPin, MessageSquareText, Microscope, NotebookPen, Pencil, Quote, Search, Sparkles, Trophy, Baby, Newspaper, Telescope, Rocket, Star, Send,
} from "lucide-react";
import { href, type Lang, type PageKey } from "@/lib/i18n";
import type { Dict, NavGroup } from "@/lib/dictionaries";
import type { MuralLite } from "./Buscador";
import { useState } from "react";
import CieloHoy, { type CieloHoyText } from "./planetario/CieloHoy";

// Planetario: la tarjeta destacada cambia según la opción que se señale
const PL_IMG: Record<string, string> = {
  planetario: "/menu/pl-saturno.webp", cielo: "/menu/pl-luna.webp", plaza: "/menu/planetario.webp", solicitar: "/menu/pl-plaza.webp",
};
// Estrellas del fondo (posiciones fijas) y la constelación de Orión que se dibuja al abrir
const ESTRELLAS_MENU = Array.from({ length: 34 }, (_, i) => ({
  x: (i * 37.7 + 11) % 100, y: (i * 61.3 + 7) % 100, r: i % 5 === 0 ? 1.6 : i % 3 === 0 ? 1.1 : 0.7, d: (i * 0.37) % 4,
}));
const ORION = "M70 18 L82 30 L76 48 L88 66 M76 48 L70 50 L64 52 M64 52 L58 70 M64 52 L62 30 L70 18";
const ORION_PTS: [number, number][] = [[70, 18], [82, 30], [76, 48], [70, 50], [64, 52], [88, 66], [58, 70], [62, 30]];

type Mega = { title: string[]; lead: string; stats?: string[][]; path?: string[]; items: Record<string, string>;
  feature: { img: string; tag: string; title: string; text: string; page: string; hash?: string } };

export const ICONS: Record<string, [React.ComponentType<{ size?: number; "aria-hidden"?: boolean }>, string, string]> = {
  historia: [Building2, "#e4e9f7", "#1a3278"], rector: [Quote, "#f8ecd0", "#8a6410"],
  niveles: [Layers, "#e4e9f7", "#1a3278"], preescolar: [Baby, "#f8ecd0", "#8a6410"], primaria: [Pencil, "#e4e9f7", "#1a3278"],
  secundaria: [Microscope, "#dff2ef", "#14857a"], media: [GraduationCap, "#ece5fa", "#7650c9"], bilinguismo: [Languages, "#f9e3da", "#c4552f"],
  pedagogia: [Brain, "#fff1c2", "#8a6410"], planetario: [Rocket, "#e4e9f7", "#1a3278"], cielo: [Star, "#fff1c2", "#8a6410"], plaza: [Telescope, "#dff2ef", "#14857a"], solicitar: [Send, "#ece5fa", "#7650c9"],
  proceso: [ClipboardList, "#e4e9f7", "#1a3278"], preinscripcion: [NotebookPen, "#f8ecd0", "#8a6410"], preguntas: [FileQuestion, "#dff2ef", "#14857a"],
  resultados: [Trophy, "#f8ecd0", "#8a6410"], noticias: [Newspaper, "#ece5fa", "#7650c9"],
  visitanos: [MapPin, "#f9e3da", "#c4552f"], radicar: [MessageSquareText, "#ece5fa", "#7650c9"], consultar: [Search, "#e4e9f7", "#1a3278"],
};

export default function MegaPanel({ group, lang, t, event, onNavigate, open = true }: {
  group: NavGroup; lang: Lang; t: Dict["mega"]; event?: MuralLite; onNavigate: () => void; open?: boolean;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const [visto, setVisto] = useState(false);
  if (open && !visto) setVisto(true);
  const m = (t as unknown as Record<string, Mega & { live?: CieloHoyText; tags?: Record<string, string> }>)[group.page];
  if (!m) return null;
  const pl = group.page === "planetarium";
  const f = m.feature;
  const actual = pl && hover ? group.items.find((it) => it.hash === hover) : undefined;
  const loc = lang === "es" ? "es-CO" : "en-US";
  const ev = event?.eventDate ? new Date(`${event.eventDate}T12:00:00`) : null;
  const twoCols = group.items.length > 3;

  return (
    <div className="grid overflow-hidden rounded-[28px] bg-paper text-ink shadow-[0_40px_80px_-30px_rgba(6,11,26,0.75)] ring-1 ring-black/5"
      style={{ gridTemplateColumns: twoCols ? "1fr 1.55fr 1fr" : "1.1fr 1.2fr 1fr" }}>
      {/* Presentación */}
      <div className={`${pl ? "mm-cielo" : "doodle-bg"} relative overflow-hidden bg-[linear-gradient(160deg,var(--navy-2),var(--ink))] p-8 text-white`} data-open={open ? "" : undefined}>
        {pl && (
          <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden>
            {ESTRELLAS_MENU.map((e, i) => <circle key={i} className="mm-titila" cx={e.x} cy={e.y} r={e.r * 0.35} fill="#fff" style={{ animationDelay: `${e.d}s` }} />)}
            <g transform="translate(49 -7) scale(0.56)">
            <path className="mm-orion" d={ORION} pathLength={1} fill="none" stroke="#e3b23c" strokeWidth="0.55" strokeLinecap="round" strokeLinejoin="round" />
            {ORION_PTS.map(([x, y], i) => <circle key={`o${i}`} className="mm-orion-st" cx={x} cy={y} r={i === 0 || i === 6 ? 0.9 : 0.65} fill="#f3dfa6" style={{ animationDelay: `${0.25 + i * 0.12}s` }} />)}
            </g>
          </svg>
        )}
        <p className="relative text-[0.7rem] font-extrabold uppercase tracking-[0.18em] text-gold">{group.label}</p>
        <p className="relative mt-3 font-[family-name:var(--font-display)] text-[2.05rem] leading-[1.04] tracking-[-0.02em]">
          {m.title[0]}<em className="italic text-gold">{m.title[1]}</em>
        </p>
        <p className="relative mt-3 text-[0.92rem] leading-relaxed text-white/72">{m.lead}</p>
        {m.path && (
          <div className="relative mt-7" aria-hidden>
            <div className="flex items-center">
              {m.path.map((_, i) => (
                <span key={i} className={`flex items-center ${i < m.path!.length - 1 ? "flex-1" : ""}`}>
                  <i className="block h-3 w-3 flex-none rounded-full bg-gold shadow-[0_0_0_5px_rgba(227,178,60,0.2)]" />
                  {i < m.path!.length - 1 && <span className="h-[2px] flex-1 bg-gradient-to-r from-gold to-gold/30" />}
                </span>
              ))}
            </div>
            <div className="mt-2.5 flex justify-between font-[family-name:var(--font-mono-hud)] text-[0.66rem] text-white/70">
              {m.path.map((p) => <span key={p}>{p}</span>)}
            </div>
          </div>
        )}
        {pl && m.live ? (
          <CieloHoy t={m.live} lang={lang} active={visto} />
        ) : m.stats && (
          <dl className={`relative mt-6 grid gap-2 ${m.stats.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}>
            {m.stats.map(([n, l]) => (
              <div key={l} className="rounded-2xl bg-white/[0.07] px-3 py-2.5 ring-1 ring-white/10">
                <dt className="font-[family-name:var(--font-display)] text-[1.35rem] leading-none text-gold">{n}</dt>
                <dd className="mt-1.5 font-[family-name:var(--font-mono-hud)] text-[0.6rem] uppercase leading-snug tracking-[0.08em] text-white/70">{l}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      {/* Opciones */}
      <ul className={`grid content-start gap-1 p-5 ${twoCols ? "grid-cols-2" : "grid-cols-1"}`}>
        {group.items.map((it) => {
          const [Icon, bg, fg] = ICONS[it.hash ?? ""] ?? [Sparkles, "#e4e9f7", "#1a3278"];
          return (
            <li key={it.label} onMouseEnter={pl ? () => setHover(it.hash ?? null) : undefined} onFocus={pl ? () => setHover(it.hash ?? null) : undefined}>
              <Link href={href(lang, it.page, it.hash)} onClick={onNavigate}
                className="group flex items-start gap-3.5 rounded-2xl p-3 transition-[background-color,box-shadow] hover:bg-white hover:shadow-[0_12px_26px_-18px_rgba(12,22,49,0.6)] focus-visible:bg-white">
                <span className="flex h-11 w-11 flex-none items-center justify-center rounded-xl transition-transform group-hover:scale-105" style={{ background: bg, color: fg }}>
                  <Icon size={20} aria-hidden />
                </span>
                <span className="min-w-0">
                  <b className="block text-[0.96rem] font-bold leading-tight">{it.label}</b>
                  {it.hash && m.items[it.hash] && <small className="mt-1 block text-[0.8rem] leading-snug text-muted">{m.items[it.hash]}</small>}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      {/* Destacado y próximo evento */}
      <div className="flex flex-col gap-3 border-l border-line p-5">
        <p className="text-[0.66rem] font-extrabold uppercase tracking-[0.18em] text-navy">{t.featured}</p>
        <Link href={actual ? href(lang, actual.page, actual.hash) : href(lang, f.page as PageKey, f.hash)} onClick={onNavigate} className="group overflow-hidden rounded-[18px] bg-white shadow-[0_14px_30px_-20px_rgba(12,22,49,0.6)]">
          <span className="relative block aspect-[16/9] overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={f.img} alt="" loading="lazy" className="h-full w-full object-cover transition-[transform,opacity] duration-500 group-hover:scale-105" style={actual ? { opacity: 0 } : undefined} />
            {pl && visto && Object.entries(PL_IMG).map(([k, src]) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={k} src={src} alt="" className="absolute inset-0 h-full w-full object-cover transition-[transform,opacity] duration-500 group-hover:scale-105" style={{ opacity: actual?.hash === k ? 1 : 0 }} />
            ))}
            <span className="absolute left-3 top-3 rounded-full bg-gold px-2.5 py-1 text-[0.62rem] font-extrabold uppercase tracking-[0.1em] text-ink">{actual && m.tags?.[actual.hash ?? ""] || f.tag}</span>
          </span>
          <span className="block p-4">
            <b className="block font-[family-name:var(--font-display)] text-[1.08rem] font-medium leading-snug">{actual ? actual.label : f.title}</b>
            <span className="mt-1.5 inline-flex items-center gap-1 text-[0.8rem] font-bold text-navy-2">{actual ? m.items[actual.hash ?? ""] : f.text} <ArrowRight size={14} aria-hidden className="transition-transform group-hover:translate-x-0.5" /></span>
          </span>
        </Link>
        {event && ev && (
          <Link href={`${href(lang, "mural")}#nota-${event.id}`} onClick={onNavigate} className="flex items-center gap-3 rounded-2xl bg-white p-2.5 ring-1 ring-line hover:ring-navy/30">
            <span className="flex h-14 w-[52px] flex-none flex-col items-center justify-center rounded-xl bg-[#b9861a] text-white">
              <small className="text-[0.58rem] font-extrabold uppercase tracking-[0.14em]">{new Intl.DateTimeFormat(loc, { month: "short" }).format(ev).replace(".", "")}</small>
              <b className="font-[family-name:var(--font-display)] text-[1.5rem] font-medium leading-none">{ev.getDate()}</b>
            </span>
            <span className="min-w-0">
              <span className="flex items-center gap-1 text-[0.62rem] font-extrabold uppercase tracking-[0.12em] text-[#8a6410]"><CalendarDays size={11} aria-hidden /> {t.nextEvent}</span>
              <b className="mt-0.5 block truncate text-[0.86rem] font-bold">{event.title}</b>
              <small className="block truncate text-[0.74rem] text-muted">{[event.eventTime, event.place].filter(Boolean).join(" · ") || t.fromMural}</small>
            </span>
          </Link>
        )}
      </div>
    </div>
  );
}
