"use client";

// Adelanto del mural en el inicio: historias con fotos, y tarjetas que se deslizan (próximo evento,
// fijadas y lo más reciente). Tocar una foto abre el visor tipo historia; el título lleva al mural.
import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarDays, Images, Pin } from "@/components/iconos";
import { WhatsAppIcon } from "@/components/BrandIcons";
import type { Dict } from "@/lib/dictionaries";
import { todayBogota, type MuralPost } from "@/lib/records";
import { KIND_STYLE } from "./estilos";
import Burbujas from "./Burbujas";
import VisorHistorias from "./VisorHistorias";
import { slidesOf, storyGroups, type StoryGroup } from "./historias";

type Lang = "es" | "en";
const sinCambios = () => () => {};

export default function MuralInicio({ posts, lang, t, muralHref, shareBase, todayServer }: {
  posts: MuralPost[]; lang: Lang; t: Dict["mural"]; muralHref: string; shareBase: string; todayServer: string;
}) {
  const m = t;
  const today = useSyncExternalStore(sinCambios, todayBogota, () => todayServer);
  const rail = useRef<HTMLUListElement>(null);
  const [visor, setVisor] = useState<{ groups: StoryGroup[]; g: number; s: number } | null>(null);
  const groups = useMemo(() => storyGroups(posts), [posts]);
  const byId = useMemo(() => Object.fromEntries(posts.map((p) => [p.id, p])), [posts]);

  // Orden: próximo evento, luego fijadas y lo más reciente (máximo 8 tarjetas)
  const cards = useMemo(() => {
    const next = posts.filter((p) => p.eventDate && p.eventDate >= today).sort((a, b) => a.eventDate.localeCompare(b.eventDate))[0];
    return [next, ...posts.filter((p) => p.id !== next?.id)].filter(Boolean).slice(0, 8) as MuralPost[];
  }, [posts, today]);

  const loc = lang === "es" ? "es-CO" : "en-US";
  const fmt = (d: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(loc, o).format(new Date(`${d.slice(0, 10)}T12:00:00`));
  const title = (p: MuralPost) => (lang === "en" && p.titleEn) || p.titleEs;
  const body = (p: MuralPost) => (lang === "en" && p.bodyEn) || p.bodyEs;
  const scroll = (dir: 1 | -1) => rail.current?.scrollBy({ left: dir * (rail.current.clientWidth * 0.8), behavior: "smooth" });
  const openPost = (p: MuralPost) => {
    const slides = slidesOf(p);
    setVisor({ groups: [{ kind: p.kind, slides, cover: slides[0], latest: p.createdAt, postIds: [p.id] }], g: 0, s: 0 });
  };

  return (
    <section aria-labelledby="mural-inicio" className="doodle-bg doodle-claro bg-paper pb-[clamp(72px,10vw,128px)]">
      <div className="wrap">
        <div className="rounded-[28px] bg-white p-5 ring-1 ring-line sm:p-10">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="eyebrow text-navy">{m.eyebrow}</p>
              <h2 id="mural-inicio" className="mt-3 font-[family-name:var(--font-display)] text-[clamp(1.9rem,3.2vw,2.6rem)] leading-tight text-ink">{m.homeTitle}</h2>
            </div>
            <div className="flex items-center gap-2 self-start sm:self-auto">
              {cards.length > 2 && (
                <span className="hidden gap-2 md:flex">
                  <button type="button" onClick={() => scroll(-1)} aria-label={m.morePrev} className="flex h-11 w-11 items-center justify-center rounded-full ring-1 ring-line hover:bg-paper-2"><ArrowLeft size={18} aria-hidden /></button>
                  <button type="button" onClick={() => scroll(1)} aria-label={m.moreNext} className="flex h-11 w-11 items-center justify-center rounded-full ring-1 ring-line hover:bg-paper-2"><ArrowRight size={18} aria-hidden /></button>
                </span>
              )}
              <Link href={muralHref} className="btn btn-primary !min-h-11 !text-sm"><Pin size={16} aria-hidden /> {m.homeCta}</Link>
            </div>
          </div>

          {posts.length === 0 ? (
            <p className="mt-6 max-w-2xl text-muted">{m.emptyLead}</p>
          ) : (
            <>
              <Burbujas groups={groups} t={m} today={today} onOpen={(g) => setVisor({ groups, g, s: 0 })} className="mt-7" />
              <ul ref={rail} className="-mx-5 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pb-2 [scrollbar-width:none] sm:-mx-10 sm:scroll-px-10 sm:px-10">
                {cards.map((p) => {
                  const k = KIND_STYLE[p.kind];
                  const Icon = k.icon;
                  const slides = slidesOf(p);
                  const isNext = p.eventDate && p.eventDate >= today && p === cards[0];
                  const link = `${muralHref}#nota-${p.id}`;
                  const wa = `https://wa.me/?text=${encodeURIComponent(`📌 ${m.whatsappPrefix}\n*${title(p)}*\n${shareBase}#nota-${p.id}`)}`;
                  return (
                    <li key={p.id} className="relative flex w-[78vw] max-w-[300px] flex-none snap-start flex-col overflow-hidden rounded-[22px] bg-paper ring-1 ring-line">
                      {slides.length ? (
                        <button type="button" onClick={() => openPost(p)} aria-label={`${m.openAlbum}: ${title(p)}`} className="group relative block aspect-[5/4] overflow-hidden bg-paper-2">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={slides[0].thumb} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                          {slides.length > 1 && (
                            <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-ink/75 px-2.5 py-1 text-xs font-bold text-white"><Images size={13} aria-hidden /> {slides.length}</span>
                          )}
                        </button>
                      ) : p.eventDate ? (
                        <Link href={link} tabIndex={-1} aria-hidden className="flex aspect-[5/4] flex-col items-center justify-center text-white" style={{ background: `linear-gradient(160deg, ${k.color}, #8a6410)` }}>
                          <span className="text-sm font-bold uppercase tracking-[0.22em]">{fmt(p.eventDate, { month: "short" }).replace(".", "")}</span>
                          <span className="font-[family-name:var(--font-display)] text-[5rem] leading-[0.95]">{fmt(p.eventDate, { day: "numeric" })}</span>
                          {p.eventTime && <span className="mt-1 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">{p.eventTime}</span>}
                        </Link>
                      ) : (
                        <Link href={link} tabIndex={-1} aria-hidden className="flex aspect-[5/4] items-center justify-center p-6" style={{ background: k.soft }}>
                          <span className="line-clamp-4 text-center font-[family-name:var(--font-display)] text-[1.35rem] leading-snug" style={{ color: k.color }}>{title(p)}</span>
                        </Link>
                      )}
                      <div className="flex flex-1 flex-col p-5">
                        <span className="inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.1em]" style={{ background: k.soft, color: k.color }}>
                          {isNext ? <><CalendarDays size={12} aria-hidden /> {m.nextEvent}</> : p.pinned ? <><Pin size={12} aria-hidden /> {m.pinned}</> : <><Icon size={12} aria-hidden /> {m.kinds[p.kind]}</>}
                        </span>
                        <Link href={link} className="mt-3 line-clamp-2 font-[family-name:var(--font-display)] text-[1.15rem] leading-snug text-ink hover:underline">{title(p)}</Link>
                        {body(p) && <p className="mt-1.5 line-clamp-2 text-sm text-muted">{body(p)}</p>}
                        <div className="mt-auto flex items-center justify-between gap-2 pt-4 text-[13px] text-muted">
                          <span>{p.eventDate ? [fmt(p.eventDate, { day: "numeric", month: "short" }), p.place].filter(Boolean).join(" · ") : fmt(p.createdAt, { day: "numeric", month: "short" })}</span>
                          <a href={wa} target="_blank" rel="noopener noreferrer" aria-label={`${m.share}: ${title(p)}`} className="inline-flex min-h-11 items-center gap-1.5 font-bold text-[#0f6b3a]">
                            <WhatsAppIcon size={16} /> <span className="max-sm:sr-only">{lang === "es" ? "Compartir" : "Share"}</span>
                          </a>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      </div>
      {visor && (
        <VisorHistorias groups={visor.groups} start={{ g: visor.g, s: visor.s }} posts={byId} lang={lang} t={m}
          postHref={(id) => `${muralHref}#nota-${id}`} shareBase={shareBase} onClose={() => setVisor(null)} />
      )}
    </section>
  );
}
