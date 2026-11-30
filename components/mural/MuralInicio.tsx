import Link from "next/link";
import { ArrowRight, CalendarDays, Pin } from "lucide-react";
import { href, type Lang } from "@/lib/i18n";
import type { Dict } from "@/lib/dictionaries";
import { todayBogota, type MuralPost } from "@/lib/records";
import { KIND_STYLE } from "./estilos";

/* Adelanto del mural en el inicio: el próximo evento y las últimas publicaciones,
   con enlace al mural completo. Si aún no hay publicaciones, invita a visitarlo. */
export default function MuralInicio({ posts, lang, t }: { posts: MuralPost[]; lang: Lang; t: Dict }) {
  const m = t.mural;
  const muralHref = href(lang, "mural");
  const today = todayBogota();
  const loc = lang === "es" ? "es-CO" : "en-US";
  const fmt = (d: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(loc, o).format(new Date(`${d}T12:00:00`));
  const next = posts.filter((p) => p.eventDate && p.eventDate >= today).sort((a, b) => a.eventDate.localeCompare(b.eventDate))[0];
  const latest = posts.filter((p) => p.id !== next?.id).slice(0, next ? 2 : 3);
  const title = (p: MuralPost) => (lang === "en" && p.titleEn) || p.titleEs;

  return (
    <section aria-labelledby="mural-inicio" className="bg-paper pb-[clamp(72px,10vw,128px)]">
      <div className="wrap">
        <div className="rounded-[28px] bg-white p-6 ring-1 ring-line sm:p-10">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="eyebrow text-navy">{m.eyebrow}</p>
              <h2 id="mural-inicio" className="mt-3 font-[family-name:var(--font-display)] text-[clamp(1.9rem,3.2vw,2.6rem)] leading-tight text-ink">{m.homeTitle}</h2>
            </div>
            <Link href={muralHref} className="btn btn-primary !min-h-11 self-start !text-sm sm:self-auto">
              <Pin size={16} aria-hidden /> {m.homeCta}
            </Link>
          </div>

          {posts.length === 0 ? (
            <p className="mt-6 max-w-2xl text-muted">{m.emptyLead}</p>
          ) : (
            <ul className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
              {next && (
                <li>
                  <Link href={`${muralHref}#nota-${next.id}`} className="group flex h-full overflow-hidden rounded-2xl ring-1 ring-line transition-shadow hover:shadow-[0_18px_36px_-24px_rgba(12,22,49,0.55)]">
                    <span className="flex w-[84px] flex-none flex-col items-center justify-center py-4 text-white" style={{ background: KIND_STYLE[next.kind].color }}>
                      <span className="text-[11px] font-bold uppercase tracking-[0.16em] opacity-90">{fmt(next.eventDate, { month: "short" }).replace(".", "")}</span>
                      <span className="font-[family-name:var(--font-display)] text-[2.4rem] leading-none">{fmt(next.eventDate, { day: "numeric" })}</span>
                    </span>
                    <span className="flex min-w-0 flex-col justify-center p-4">
                      <span className="inline-flex items-center gap-1 text-[12px] font-bold uppercase tracking-[0.12em] text-navy"><CalendarDays size={13} aria-hidden /> {m.nextEvent}</span>
                      <span className="mt-1 line-clamp-2 font-[family-name:var(--font-display)] text-lg leading-snug text-ink group-hover:underline">{title(next)}</span>
                      {(next.eventTime || next.place) && <span className="mt-1 line-clamp-1 text-sm text-muted">{[next.eventTime, next.place].filter(Boolean).join(" · ")}</span>}
                    </span>
                  </Link>
                </li>
              )}
              {latest.map((p) => {
                const k = KIND_STYLE[p.kind];
                const Icon = k.icon;
                return (
                  <li key={p.id}>
                    <Link href={`${muralHref}#nota-${p.id}`} className="group flex h-full flex-col rounded-2xl p-5 ring-1 ring-line transition-shadow hover:shadow-[0_18px_36px_-24px_rgba(12,22,49,0.55)]">
                      <span className="inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-bold uppercase tracking-[0.1em]" style={{ background: k.soft, color: k.color }}>
                        <Icon size={13} aria-hidden /> {m.kinds[p.kind]}
                      </span>
                      <span className="mt-3 line-clamp-2 font-[family-name:var(--font-display)] text-lg leading-snug text-ink group-hover:underline">{title(p)}</span>
                      <span className="mt-auto inline-flex items-center gap-1 pt-3 text-sm font-semibold text-navy">{m.readMore} <ArrowRight size={14} aria-hidden /></span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
