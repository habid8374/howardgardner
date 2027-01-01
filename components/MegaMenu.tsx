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

export default function MegaPanel({ group, lang, t, event, onNavigate }: {
  group: NavGroup; lang: Lang; t: Dict["mega"]; event?: MuralLite; onNavigate: () => void;
}) {
  const m = (t as unknown as Record<string, Mega>)[group.page];
  if (!m) return null;
  const f = m.feature;
  const loc = lang === "es" ? "es-CO" : "en-US";
  const ev = event?.eventDate ? new Date(`${event.eventDate}T12:00:00`) : null;
  const twoCols = group.items.length > 3;

  return (
    <div className="grid overflow-hidden rounded-[28px] bg-paper text-ink shadow-[0_40px_80px_-30px_rgba(6,11,26,0.75)] ring-1 ring-black/5"
      style={{ gridTemplateColumns: twoCols ? "1fr 1.55fr 1fr" : "1.1fr 1.2fr 1fr" }}>
      {/* Presentación */}
      <div className="doodle-bg relative overflow-hidden bg-[linear-gradient(160deg,var(--navy-2),var(--ink))] p-8 text-white">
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
        {m.stats && (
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
            <li key={it.label}>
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
        <Link href={href(lang, f.page as PageKey, f.hash)} onClick={onNavigate} className="group overflow-hidden rounded-[18px] bg-white shadow-[0_14px_30px_-20px_rgba(12,22,49,0.6)]">
          <span className="relative block aspect-[16/9] overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={f.img} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
            <span className="absolute left-3 top-3 rounded-full bg-gold px-2.5 py-1 text-[0.62rem] font-extrabold uppercase tracking-[0.1em] text-ink">{f.tag}</span>
          </span>
          <span className="block p-4">
            <b className="block font-[family-name:var(--font-display)] text-[1.08rem] font-medium leading-snug">{f.title}</b>
            <span className="mt-1.5 inline-flex items-center gap-1 text-[0.8rem] font-bold text-navy-2">{f.text} <ArrowRight size={14} aria-hidden className="transition-transform group-hover:translate-x-0.5" /></span>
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
