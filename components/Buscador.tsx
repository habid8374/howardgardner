"use client";

// «¿Qué necesitas?»: buscador del sitio en una ventana. Se abre con el botón, con Ctrl/⌘ + K o con «/».
// Responde con acciones directas (preinscribir, WhatsApp, llamar…), respuestas de las preguntas frecuentes,
// páginas del menú y publicaciones del mural. Todo se busca en el navegador, sin servicios externos.
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight, CalendarCheck, CornerDownLeft, FileQuestion, MapPin, MessageCircle, MessageSquareText,
  Navigation, NotebookPen, Phone, Pin, Search, X,
} from "@/components/iconos";
import { href, type Lang, type PageKey } from "@/lib/i18n";
import type { Dict, NavGroup } from "@/lib/dictionaries";
import { MAPS_URL, TEL_HREF, waLink } from "@/lib/site";

export type MuralLite = { id: string; title: string; eventDate: string; eventTime: string; place: string };
type T = Pick<Dict, "nav" | "wa" | "search" | "mega" | "faq">;
type Entry = { key: string; group: "actions" | "answers" | "pages" | "mural"; title: string; sub: string; kw: string; href: string; external?: boolean; icon: React.ComponentType<{ size?: number }>; tone: string };

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const QUICK_ICON: Record<string, [Entry["icon"], string]> = {
  preinscribir: [NotebookPen, "#e3b23c"], whatsapp: [MessageCircle, "#dff2ef"], llamar: [Phone, "#e4e9f7"], mapa: [MapPin, "#f9e3da"],
  visita: [CalendarCheck, "#f8ecd0"], pqrsf: [MessageSquareText, "#ece5fa"], radicado: [Search, "#e4e9f7"],
};

export default function Buscador({ lang, t, mural, open, onClose }: { lang: Lang; t: T; mural: MuralLite[]; open: boolean; onClose: () => void }) {
  const s = t.search;
  const router = useRouter();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();

  // Índice de búsqueda armado con los textos del sitio en el idioma actual
  const entries = useMemo<Entry[]>(() => {
    const quickHref: Record<string, [string, boolean?]> = {
      preinscribir: [href(lang, "admissions", "preinscripcion")], whatsapp: [waLink(t.wa.admissions), true], llamar: [TEL_HREF, true],
      mapa: [MAPS_URL, true], visita: [waLink(t.wa.visit), true], pqrsf: [href(lang, "pqrsf", "radicar")], radicado: [href(lang, "pqrsf", "consultar")],
    };
    const actions: Entry[] = s.quick.map((x) => ({
      key: `a-${x.id}`, group: "actions", title: x.title, sub: x.sub, kw: x.kw,
      href: quickHref[x.id][0], external: quickHref[x.id][1], icon: QUICK_ICON[x.id][0], tone: QUICK_ICON[x.id][1],
    }));
    const answers: Entry[] = t.faq.items.map((f, i) => ({
      key: `f-${i}`, group: "answers", title: f.q, sub: f.a, kw: f.a, href: href(lang, "admissions", "preguntas"), icon: FileQuestion, tone: "#fff1c2",
    }));
    const mega = t.mega as unknown as Record<string, { items: Record<string, string> }>;
    const pages: Entry[] = (t.nav as NavGroup[]).flatMap((g) => (g.items.length ? g.items : [{ label: g.label, page: g.page, hash: undefined }]).map((it) => ({
      key: `p-${it.page}-${it.hash ?? ""}`, group: "pages" as const, title: it.label,
      sub: (it.hash && mega[g.page]?.items[it.hash]) || g.label, kw: g.label, href: href(lang, it.page as PageKey, it.hash),
      icon: Navigation, tone: "#e4e9f7",
    })));
    const muralHref = href(lang, "mural");
    const posts: Entry[] = mural.map((p) => ({
      key: `m-${p.id}`, group: "mural", title: p.title, sub: [p.eventDate && new Intl.DateTimeFormat(lang === "es" ? "es-CO" : "en-US", { day: "numeric", month: "long" }).format(new Date(`${p.eventDate}T12:00:00`)), p.eventTime, p.place].filter(Boolean).join(" · ") || s.mural,
      kw: s.mural, href: `${muralHref}#nota-${p.id}`, icon: Pin, tone: "#ece5fa",
    }));
    return [...actions, ...answers, ...pages, ...posts];
  }, [lang, t, s, mural]);

  const results = useMemo(() => {
    const tokens = norm(q).split(/\s+/).filter((w) => w.length > 1);
    if (!tokens.length) return entries.filter((e) => e.group === "actions").slice(0, 5).concat(entries.filter((e) => e.group === "mural").slice(0, 2));
    const scored = entries.map((e) => {
      const title = norm(e.title), rest = norm(`${e.sub} ${e.kw}`);
      let score = 0;
      for (const w of tokens) {
        if (title.includes(w)) score += 3;
        else if (rest.includes(w)) score += 1;
        else return null; // todas las palabras deben aparecer
      }
      return { e, score: score + (e.group === "actions" ? 0.5 : 0) };
    }).filter((x): x is { e: Entry; score: number } => x !== null);
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 9).map((x) => x.e);
  }, [q, entries]);

  // Al abrir: limpiar, enfocar el campo y bloquear el fondo
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => input.current?.focus());
    return () => { document.body.style.overflow = overflow; before?.focus?.(); };
  }, [open]);

  const go = useCallback((e: Entry | undefined) => {
    if (!e) return;
    onClose();
    if (e.external) window.open(e.href, e.href.startsWith("tel:") ? "_self" : "_blank", "noopener,noreferrer");
    else router.push(e.href);
  }, [onClose, router]);

  function onKey(ev: React.KeyboardEvent) {
    if (ev.key === "ArrowDown") { ev.preventDefault(); setSel((i) => Math.min(i + 1, results.length - 1)); }
    else if (ev.key === "ArrowUp") { ev.preventDefault(); setSel((i) => Math.max(i - 1, 0)); }
    else if (ev.key === "Enter") { ev.preventDefault(); go(results[sel]); }
    else if (ev.key === "Escape") { ev.preventDefault(); onClose(); }
  }

  // Mantener visible la opción elegida con el teclado
  useEffect(() => { document.getElementById(`${listId}-${sel}`)?.scrollIntoView({ block: "nearest" }); }, [sel, listId]);

  if (!open) return null;
  const groups: Entry["group"][] = ["actions", "answers", "pages", "mural"];
  const titles = { actions: s.actions, answers: s.answers, pages: s.pages, mural: s.mural };

  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center bg-[rgba(6,11,26,0.6)] p-3 pt-[min(12vh,110px)] backdrop-blur-sm sm:p-6 sm:pt-[min(14vh,130px)]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <style>{`@keyframes hg-pal{from{opacity:0;transform:translateY(-8px) scale(.98)}to{opacity:1;transform:none}}`}</style>
      <div role="dialog" aria-modal="true" aria-label={s.label} className="flex max-h-[min(640px,80dvh)] w-full max-w-[680px] flex-col overflow-hidden rounded-[24px] bg-white text-ink shadow-[0_50px_100px_-30px_rgba(6,11,26,0.85)] motion-safe:animate-[hg-pal_.18s_ease-out]">
        <div className="flex items-center gap-3 border-b border-line px-5 py-4 sm:px-6">
          <Search size={22} className="flex-none text-navy" aria-hidden />
          <input
            ref={input} value={q} onChange={(e) => { setQ(e.target.value); setSel(0); }} onKeyDown={onKey}
            placeholder={s.placeholder} aria-label={s.label} role="combobox" aria-expanded="true" aria-controls={listId}
            aria-activedescendant={results.length ? `${listId}-${sel}` : undefined} autoComplete="off" spellCheck={false} enterKeyHint="go"
            className="min-w-0 flex-1 bg-transparent text-[1.1rem] outline-none placeholder:text-muted sm:text-[1.2rem]"
          />
          <button type="button" onClick={onClose} aria-label={s.close} className="flex h-10 w-10 flex-none items-center justify-center rounded-full hover:bg-paper-2"><X size={20} aria-hidden /></button>
        </div>

        {!q && (
          <div className="flex flex-wrap gap-2 px-5 pt-4 sm:px-6">
            {s.suggestions.map((x) => (
              <button key={x} type="button" onClick={() => { setQ(x); setSel(0); input.current?.focus(); }} className="min-h-9 rounded-full border border-line px-3.5 text-[0.85rem] font-semibold hover:border-navy/40 hover:bg-paper">{x}</button>
            ))}
          </div>
        )}

        <ul id={listId} role="listbox" aria-label={s.label} className="flex-1 overflow-y-auto px-3 py-3">
          {results.length === 0 && (
            <li className="px-4 py-8 text-center text-muted">
              {s.empty}
              <a href={waLink(t.wa.admissions)} target="_blank" rel="noopener noreferrer" className="mt-4 mx-auto flex w-fit items-center gap-2 rounded-full bg-[#108043] px-5 py-3 font-bold text-white"><MessageCircle size={18} aria-hidden /> WhatsApp</a>
            </li>
          )}
          {groups.map((g) => {
            const items = results.map((e, i) => ({ e, i })).filter((x) => x.e.group === g);
            if (!items.length) return null;
            return (
              <li key={g} role="presentation">
                <p className="px-3 pb-1 pt-3 text-[0.68rem] font-bold uppercase tracking-[0.16em] text-muted">{titles[g]}</p>
                <ul role="presentation">
                  {items.map(({ e, i }) => {
                    const Icon = e.icon;
                    return (
                      <li key={e.key} id={`${listId}-${i}`} role="option" aria-selected={i === sel}
                        onMouseMove={() => setSel(i)} onClick={() => go(e)}
                        className={`flex cursor-pointer items-center gap-3.5 rounded-2xl px-3 py-2.5 ${i === sel ? "bg-paper" : ""}`}>
                        <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl text-ink" style={{ background: e.tone }}><Icon size={18} /></span>
                        <span className="min-w-0 flex-1">
                          <b className="block truncate text-[0.95rem] font-semibold">{e.title}</b>
                          <small className="block truncate text-[0.8rem] text-muted">{e.sub}</small>
                        </span>
                        {i === sel && (e.external ? <ArrowUpRight size={16} className="flex-none text-muted" aria-hidden /> : <CornerDownLeft size={16} className="flex-none text-muted" aria-hidden />)}
                      </li>
                    );
                  })}
                </ul>
              </li>
            );
          })}
        </ul>

        <div className="hidden items-center gap-5 bg-paper px-6 py-2.5 font-[family-name:var(--font-mono-hud)] text-[0.72rem] text-muted sm:flex">
          <span>↑↓ {s.hintMove}</span><span>↵ {s.hintOpen}</span><span>Esc {s.hintClose}</span>
        </div>
      </div>
    </div>
  );
}
