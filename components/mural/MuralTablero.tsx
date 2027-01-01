"use client";

// Mural de familias: notas tipo papel con cinta de color por categoría, avisos fijados arriba,
// próximas fechas como boletos de calendario (con cuenta regresiva y archivo .ics) y botón
// para compartir cada nota por WhatsApp. Lo publica el colegio desde el panel.
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { CalendarPlus, Check, Clock, FileText, Images, Link2, MapPin, Pin } from "@/components/iconos";
import { KIND_STYLE } from "./estilos";
import Burbujas from "./Burbujas";
import VisorHistorias from "./VisorHistorias";
import { slidesOf, storyGroups, type StoryGroup } from "./historias";
import { WhatsAppIcon } from "@/components/BrandIcons";
import type { Dict } from "@/lib/dictionaries";
import { MURAL_KINDS, todayBogota, type MuralKind, type MuralPost } from "@/lib/records";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type Lang = "es" | "en";
type T = Dict["mural"];


const sinCambios = () => () => {};

/* ── Fechas ── */
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86400000);
const parts = (d: string, lang: Lang) => {
  const date = new Date(`${d}T12:00:00`);
  const loc = lang === "es" ? "es-CO" : "en-US";
  return {
    day: date.getDate(),
    month: new Intl.DateTimeFormat(loc, { month: "short" }).format(date).replace(".", ""),
    weekday: new Intl.DateTimeFormat(loc, { weekday: "long" }).format(date),
    long: new Intl.DateTimeFormat(loc, { day: "numeric", month: "long", year: "numeric" }).format(date),
  };
};
function countdown(d: string, today: string, t: T) {
  const n = daysBetween(today, d);
  if (n < 0) return { text: t.past, tone: "past" as const };
  if (n === 0) return { text: t.today, tone: "now" as const };
  if (n === 1) return { text: t.tomorrow, tone: "soon" as const };
  return { text: t.inDays.replace("{n}", String(n)), tone: n <= 7 ? ("soon" as const) : ("later" as const) };
}

/* ── Archivo de calendario (.ics), día completo; la hora y el lugar van en la descripción ── */
function downloadIcs(p: MuralPost, title: string, body: string) {
  const d = p.eventDate.replace(/-/g, "");
  const next = new Date(`${p.eventDate}T12:00:00`);
  next.setDate(next.getDate() + 1);
  const end = next.toISOString().slice(0, 10).replace(/-/g, "");
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
  const desc = [p.eventTime, body].filter(Boolean).join("\n");
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Howard Gardner Bilingual School//Mural//ES", "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT", `UID:${p.id}@howardgardner`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${end}`, `SUMMARY:${esc(title)}`,
    desc && `DESCRIPTION:${esc(desc.slice(0, 900))}`, p.place && `LOCATION:${esc(p.place)}`,
    "END:VEVENT", "END:VCALENDAR",
  ].filter(Boolean).join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${title.slice(0, 50).replace(/[^\p{L}\p{N} -]/gu, "").trim() || "evento"}.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const pick = (p: MuralPost, lang: Lang) => ({
  title: (lang === "en" && p.titleEn) || p.titleEs,
  body: (lang === "en" && p.bodyEn) || p.bodyEs,
});

/* ── Nota ── */
export function Nota({ p, lang, t, today, big = false, campusName, shareBase, onOpenPhotos }: {
  p: MuralPost; lang: Lang; t: T; today: string | null; index?: number; big?: boolean; campusName?: string; shareBase: string;
  onOpenPhotos?: (i: number) => void;
}) {
  const slides = slidesOf(p);
  const k = KIND_STYLE[p.kind];
  const Icon = k.icon;
  const { title, body } = pick(p, lang);
  const long = body.length > 280;
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const link = `${shareBase}#nota-${p.id}`;
  const wa = `https://wa.me/?text=${encodeURIComponent(`📌 ${t.whatsappPrefix}\n*${title}*\n${link}`)}`;
  const ev = p.eventDate ? parts(p.eventDate, lang) : null;
  const cd = p.eventDate && today ? countdown(p.eventDate, today, t) : null;

  async function copy() {
    try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {}
  }

  return (
    <article
      id={`nota-${p.id}`}
      className={`mural-nota group relative scroll-mt-32 overflow-hidden rounded-[22px] bg-white p-6 shadow-[0_18px_40px_-28px_rgba(12,22,49,0.45)] ring-1 ring-line transition-[transform,box-shadow] duration-300 sm:p-7 ${big ? "lg:p-9" : ""}`}
    >
      {slides.length > 0 && (
        /* portada del álbum: al tocarla se abre el visor tipo historia (las fotos solo se sirven si la nota está publicada) */
        <button type="button" onClick={() => onOpenPhotos?.(0)} disabled={!onOpenPhotos}
          aria-label={`${t.openAlbum}: ${title} · ${t.photos.replace("{n}", String(slides.length))}`}
          className={`relative -mx-6 -mt-6 mb-5 block w-[calc(100%+3rem)] max-w-none overflow-hidden bg-paper-2 sm:-mx-7 sm:-mt-7 sm:w-[calc(100%+3.5rem)] ${big ? "aspect-[16/9] lg:-mx-9 lg:-mt-9 lg:w-[calc(100%+4.5rem)]" : "aspect-[4/3]"}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={slides[0].thumb} srcSet={slides[0].thumb === slides[0].src ? undefined : `${slides[0].thumb} 640w, ${slides[0].src} 1600w`}
            sizes={big ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw"}
            alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
          {slides.length > 1 && (
            <>
              <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-ink/75 px-2.5 py-1 text-xs font-bold text-white backdrop-blur">
                <Images size={14} aria-hidden /> {slides.length}
              </span>
              <span aria-hidden className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
                {slides.slice(0, 5).map((s, i) => <i key={s.key} className={`block h-1.5 rounded-full ${i === 0 ? "w-4 bg-white" : "w-1.5 bg-white/60"}`} />)}
              </span>
            </>
          )}
        </button>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold uppercase tracking-[0.12em]" style={{ background: k.soft, color: k.color }}>
          <Icon size={14} aria-hidden /> {t.kinds[p.kind]}
        </span>
        {p.pinned && (
          <span className="inline-flex items-center gap-1 rounded-full bg-gold px-3 py-1 text-[12px] font-bold uppercase tracking-[0.12em] text-ink">
            <Pin size={13} aria-hidden /> {t.pinned}
          </span>
        )}
        {campusName && <span className="rounded-full bg-paper-2 px-3 py-1 text-[12px] font-semibold text-muted">{campusName}</span>}
      </div>

      <div className={`mt-4 flex gap-5 ${ev ? "items-start" : ""}`}>
        {ev && (
          /* hoja de calendario de mesa */
          <div className="w-[74px] flex-none overflow-hidden rounded-2xl text-center shadow-[0_10px_20px_-14px_rgba(12,22,49,0.6)] ring-1 ring-line" aria-hidden>
            <div className="py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-white" style={{ background: k.color }}>{ev.month}</div>
            <div className="bg-white pb-1.5 pt-1 font-[family-name:var(--font-display)] text-[2.1rem] leading-none text-ink">{ev.day}</div>
          </div>
        )}
        <div className="min-w-0">
          <h3 className={`font-[family-name:var(--font-display)] leading-[1.12] text-ink ${big ? "text-[clamp(1.6rem,2.6vw,2.2rem)]" : "text-[1.45rem]"}`}>{title}</h3>
          {ev && (
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold text-navy">
              <span className="first-letter:uppercase">{ev.weekday} {ev.long}</span>
              {p.eventTime && <span className="inline-flex items-center gap-1"><Clock size={14} aria-hidden /> {p.eventTime}</span>}
              {p.place && <span className="inline-flex items-center gap-1"><MapPin size={14} aria-hidden /> {p.place}</span>}
            </p>
          )}
        </div>
      </div>

      {body && (
        <div className="relative mt-4">
          <p className={`whitespace-pre-line text-[1rem] leading-relaxed text-ink/80 ${long && !open ? "line-clamp-5" : ""}`}>{body}</p>
          {long && (
            <button type="button" onClick={() => setOpen((o) => !o)} className="mt-2 min-h-11 text-sm font-bold text-navy underline underline-offset-4">
              {open ? t.readLess : t.readMore}
            </button>
          )}
        </div>
      )}

      {cd && (
        <p className={`mt-4 inline-flex rounded-full px-3 py-1 text-[13px] font-bold ${
          cd.tone === "now" ? "bg-gold text-ink" : cd.tone === "soon" ? "bg-[#fde7d9] text-[#a2421d]" : cd.tone === "past" ? "bg-paper-2 text-muted" : "bg-[#e4e9f7] text-navy"
        }`}>{cd.text}</p>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-dashed border-line pt-4">
        {p.hasFile && !p.isImage && (
          <a href={`/api/mural/${p.id}/adjunto`} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-white">
            <FileText size={16} aria-hidden /> <span className="max-sm:hidden">{t.download}</span><span className="sm:hidden">{t.downloadShort}</span>
          </a>
        )}
        {p.eventDate && cd?.tone !== "past" && (
          <button type="button" onClick={() => downloadIcs(p, title, body)} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-paper-2 px-4 text-sm font-semibold text-ink ring-1 ring-line hover:bg-paper">
            <CalendarPlus size={16} aria-hidden /> <span className="max-sm:hidden">{t.addCalendar}</span><span className="sm:hidden">{t.calendarShort}</span>
          </button>
        )}
        <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold text-[#0f6b3a] hover:bg-[#e3f4ea]" aria-label={`${t.share}: ${title}`}>
          <WhatsAppIcon size={18} /> <span className="max-sm:sr-only">{t.share}</span>
        </a>
        <button type="button" onClick={copy} className="ml-auto inline-flex h-11 w-11 items-center justify-center rounded-full text-muted hover:bg-paper-2 hover:text-ink" aria-label={copied ? t.copied : t.copy} title={copied ? t.copied : t.copy}>
          {copied ? <Check size={18} aria-hidden /> : <Link2 size={18} aria-hidden />}
        </button>
      </div>
      <p className="mt-2 text-[12px] text-muted">{t.published} {parts(p.createdAt.slice(0, 10), lang).long}</p>
    </article>
  );
}

/* ── Boleto de "próximas fechas" ── */
function Boleto({ p, lang, t, today }: { p: MuralPost; lang: Lang; t: T; today: string | null }) {
  const k = KIND_STYLE[p.kind];
  const { title, body } = pick(p, lang);
  const ev = parts(p.eventDate, lang);
  const cd = today ? countdown(p.eventDate, today, t) : null;
  return (
    <li className="relative flex w-[78vw] max-w-[340px] flex-none snap-start overflow-hidden rounded-[22px] bg-white text-ink shadow-[0_20px_40px_-28px_rgba(12,22,49,0.6)] ring-1 ring-line">
      {/* talón con el día */}
      <div className="flex w-[92px] flex-none flex-col items-center justify-center gap-0.5 py-5 text-white" style={{ background: k.color }}>
        <span className="text-[12px] font-bold uppercase tracking-[0.16em] opacity-90">{ev.month}</span>
        <span className="font-[family-name:var(--font-display)] text-[2.8rem] leading-none">{ev.day}</span>
        <span className="text-[11px] font-semibold capitalize opacity-90">{ev.weekday.slice(0, 3)}</span>
      </div>
      {/* perforación */}
      <span aria-hidden className="absolute bottom-0 left-[92px] top-0 w-0 border-l-2 border-dashed border-white/70" />
      <span aria-hidden className="absolute -top-2.5 left-[82px] h-5 w-5 rounded-full bg-paper ring-1 ring-line" />
      <span aria-hidden className="absolute -bottom-2.5 left-[82px] h-5 w-5 rounded-full bg-paper ring-1 ring-line" />
      <div className="flex min-w-0 flex-1 flex-col p-4 pl-5">
        {cd && <span className={`w-fit rounded-full px-2.5 py-0.5 text-[12px] font-bold ${cd.tone === "now" ? "bg-gold text-ink" : cd.tone === "soon" ? "bg-[#fde7d9] text-[#a2421d]" : "bg-[#e4e9f7] text-navy"}`}>{cd.text}</span>}
        <a href={`#nota-${p.id}`} className="mt-2 line-clamp-2 font-[family-name:var(--font-display)] text-[1.15rem] leading-snug hover:underline">{title}</a>
        {(p.eventTime || p.place) && <p className="mt-1 line-clamp-1 text-[13px] text-muted">{[p.eventTime, p.place].filter(Boolean).join(" · ")}</p>}
        <button type="button" onClick={() => downloadIcs(p, title, body)} className="mt-auto inline-flex min-h-11 w-fit items-center gap-1.5 pt-2 text-[13px] font-bold text-navy">
          <CalendarPlus size={15} aria-hidden /> {t.addCalendar}
        </button>
      </div>
    </li>
  );
}

export default function MuralTablero({ posts, lang, t, todayServer, campuses, shareBase }: {
  posts: MuralPost[]; lang: Lang; t: T; todayServer: string; campuses: Record<string, string>; shareBase: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  // Fecha de hoy: la del servidor al generar la página y, ya en el navegador, la del momento
  const today = useSyncExternalStore(sinCambios, todayBogota, () => todayServer);
  const [filter, setFilter] = useState<MuralKind | "all">("all");

  // Si se abre un enlace compartido (#nota-...), se resalta esa nota
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id.startsWith("nota-")) return;
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ block: "center" });
    el.classList.add("mural-resaltada");
    const tm = setTimeout(() => el.classList.remove("mural-resaltada"), 2600);
    return () => clearTimeout(tm);
  }, []);

  const pinned = posts.filter((p) => p.pinned);
  const rest = posts.filter((p) => !p.pinned && (filter === "all" || p.kind === filter));
  const upcoming = useMemo(
    () => posts.filter((p) => p.eventDate && today && daysBetween(today, p.eventDate) >= 0).sort((a, b) => a.eventDate.localeCompare(b.eventDate)).slice(0, 8),
    [posts, today]
  );
  const counts = useMemo(() => Object.fromEntries(MURAL_KINDS.map((k) => [k, posts.filter((p) => !p.pinned && p.kind === k).length])), [posts]);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const notes = gsap.utils.toArray<HTMLElement>(".mural-nota", root.current);
      gsap.set(notes, { autoAlpha: 0, y: 26 });
      ScrollTrigger.batch(notes, { start: "top 92%", once: true, onEnter: (b) => gsap.to(b, { autoAlpha: 1, y: 0, stagger: 0.07, duration: 0.6, ease: "power2.out", clearProps: "transform,opacity,visibility" }) });
    });
    return () => mm.revert();
  }, { scope: root, dependencies: [filter], revertOnUpdate: true });

  const campusName = (p: MuralPost) => (p.campus ? campuses[p.campus] : undefined);

  // Historias (una por categoría con fotos) y visor a pantalla completa
  const groups = useMemo(() => storyGroups(posts), [posts]);
  const byId = useMemo(() => Object.fromEntries(posts.map((p) => [p.id, p])), [posts]);
  const [visor, setVisor] = useState<{ groups: StoryGroup[]; g: number; s: number } | null>(null);
  const openPost = (p: MuralPost, i: number) => {
    const slides = slidesOf(p);
    if (slides.length) setVisor({ groups: [{ kind: p.kind, slides, cover: slides[0], latest: p.createdAt, postIds: [p.id] }], g: 0, s: i });
  };

  if (!posts.length) {
    return (
      <section className="doodle-bg doodle-claro section bg-paper">
        <div className="wrap max-w-2xl text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gold-soft text-ink"><Pin size={28} aria-hidden /></span>
          <h2 className="h-section mt-6 text-ink">{t.emptyTitle}</h2>
          <p className="lead mt-4 text-muted">{t.emptyLead}</p>
        </div>
      </section>
    );
  }

  return (
    <div ref={root}>
      <style>{`
        @media (min-width: 1024px) and (prefers-reduced-motion: no-preference) {
          .mural-nota:hover { transform: translateY(-4px); box-shadow: 0 28px 50px -30px rgba(12,22,49,.55); }
        }
        .mural-resaltada { outline: 3px solid var(--gold); outline-offset: 6px; }
      `}</style>

      <section className="doodle-bg doodle-claro section bg-paper">
        <div className="wrap">
          {groups.length > 0 && (
            <div className="mb-12">
              <h2 className="font-[family-name:var(--font-display)] text-[clamp(1.8rem,3vw,2.4rem)] leading-tight text-ink">{t.storiesTitle}</h2>
              <p className="mt-1 text-muted">{t.storiesLead}</p>
              <Burbujas groups={groups} t={t} today={today || todayServer} onOpen={(g) => setVisor({ groups, g, s: 0 })} className="mt-5" />
            </div>
          )}
          {upcoming.length > 0 && (
            <div aria-labelledby="mural-proximas" className="mb-14">
              <h2 id="mural-proximas" className="font-[family-name:var(--font-display)] text-[clamp(1.8rem,3vw,2.4rem)] leading-tight text-ink">{t.upcoming}</h2>
              <p className="mt-1 text-muted">{t.upcomingLead}</p>
              <ul className="-mx-4 mt-6 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-5 pt-3 [scrollbar-width:thin]">
                {upcoming.map((p) => <Boleto key={p.id} p={p} lang={lang} t={t} today={today} />)}
              </ul>
            </div>
          )}

          {pinned.length > 0 && (
            <div className="mb-12 grid grid-cols-1 gap-7 pt-4 lg:grid-cols-2">
              {pinned.map((p, i) => <Nota key={p.id} p={p} lang={lang} t={t} today={today} index={i + 1} big campusName={campusName(p)} shareBase={shareBase} onOpenPhotos={(n) => openPost(p, n)} />)}
            </div>
          )}

          <div role="group" aria-label={t.filterLabel} className="mb-10 flex flex-wrap gap-2">
            {(["all", ...MURAL_KINDS.filter((k) => counts[k] > 0)] as const).map((k) => {
              const on = filter === k;
              const st = k === "all" ? null : KIND_STYLE[k];
              return (
                <button
                  key={k} type="button" aria-pressed={on} onClick={() => setFilter(k)}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold ring-1 transition-colors ${on ? "bg-ink text-white ring-ink" : "bg-white text-ink ring-line hover:ring-ink/40"}`}
                >
                  {st && <span className="h-2.5 w-2.5 rounded-full" style={{ background: st.color }} aria-hidden />}
                  {k === "all" ? t.all : t.kindsPlural[k]}
                  <span className={`text-xs ${on ? "text-white/70" : "text-muted"}`}>{k === "all" ? posts.length - pinned.length : counts[k]}</span>
                </button>
              );
            })}
          </div>

          {rest.length ? (
            <div className="columns-1 gap-7 md:columns-2 xl:columns-3">
              {rest.map((p, i) => (
                <div key={p.id} className="inline-block w-full break-inside-avoid pb-8 pt-4">
                  <Nota p={p} lang={lang} t={t} today={today} index={i} campusName={campusName(p)} shareBase={shareBase} onOpenPhotos={(n) => openPost(p, n)} />
                </div>
              ))}
            </div>
          ) : (
            <p className="py-10 text-center text-muted">{t.noneInFilter}</p>
          )}
        </div>
      </section>
      {visor && (
        <VisorHistorias groups={visor.groups} start={{ g: visor.g, s: visor.s }} posts={byId} lang={lang} t={t}
          postHref={(id) => `#nota-${id}`} shareBase={shareBase} onClose={() => setVisor(null)} />
      )}
    </div>
  );
}
