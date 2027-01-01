"use client";

// Visor de fotos tipo historia: pantalla completa, barras de avance, pasa sola cada 5 s
// (se detiene al mantener presionado o con «reducir movimiento»), toques a los lados, flechas
// del teclado, deslizar con el dedo, compartir por WhatsApp y descargar. Al terminar un grupo
// sigue el siguiente. En computador muestra al lado las miniaturas de la publicación.
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Pause, Play, X } from "@/components/iconos";
import { WhatsAppIcon } from "@/components/BrandIcons";
import type { Dict } from "@/lib/dictionaries";
import type { MuralPost } from "@/lib/records";
import { KIND_STYLE } from "./estilos";
import { seenStore, type StoryGroup } from "./historias";

type T = Dict["mural"];
const DURATION = 5000;

export type VisorProps = {
  groups: StoryGroup[];
  start: { g: number; s: number };
  posts: Record<string, MuralPost>;
  lang: "es" | "en";
  t: T;
  postHref: (id: string) => string;
  shareBase: string;
  onClose: () => void;
};

export default function VisorHistorias({ groups, start, posts, lang, t, postHref, shareBase, onClose }: VisorProps) {
  const [pos, setPos] = useState(start);
  const [paused, setPaused] = useState(false);
  const [still] = useState(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const closeRef = useRef<HTMLButtonElement>(null);
  const press = useRef<{ x: number; y: number; t: number } | null>(null);

  const group = groups[pos.g];
  const slide = group.slides[pos.s];
  const post = posts[slide.postId];
  const title = (lang === "en" && post?.titleEn) || post?.titleEs || "";
  const k = KIND_STYLE[group.kind];
  const ofPost = group.slides.filter((s) => s.postId === slide.postId);
  const nInPost = ofPost.findIndex((s) => s.key === slide.key) + 1;

  const posRef = useRef(pos);
  useEffect(() => { posRef.current = pos; }, [pos]);
  const next = useCallback(() => {
    const p = posRef.current;
    if (p.s < groups[p.g].slides.length - 1) setPos({ g: p.g, s: p.s + 1 });
    else if (p.g < groups.length - 1) setPos({ g: p.g + 1, s: 0 });
    else onClose(); // terminó la última historia
  }, [groups, onClose]);
  const prev = useCallback(() => {
    const p = posRef.current;
    if (p.s > 0) setPos({ g: p.g, s: p.s - 1 });
    else if (p.g > 0) setPos({ g: p.g - 1, s: groups[p.g - 1].slides.length - 1 });
  }, [groups]);

  // Marca la publicación como vista (para el anillo gris de las burbujas)
  useEffect(() => { seenStore.add([slide.postId]); }, [slide.postId]);

  // Teclado, bloqueo del fondo y foco: al abrir va al botón de cerrar y al cerrar vuelve a donde estaba
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") prev();
      else if (e.key === " " && (e.target as HTMLElement)?.tagName !== "BUTTON") { e.preventDefault(); setPaused((v) => !v); }
    };
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = overflow; before?.focus?.(); };
  }, [next, prev, onClose]);

  // Precarga la siguiente foto
  useEffect(() => {
    const n = group.slides[pos.s + 1] ?? groups[pos.g + 1]?.slides[0];
    if (n) { const img = new Image(); img.src = n.src; }
  }, [pos, group, groups]);

  function onDown(e: React.PointerEvent) {
    press.current = { x: e.clientX, y: e.clientY, t: Date.now() };
    setPaused(true);
  }
  function onUp(e: React.PointerEvent) {
    const p = press.current;
    press.current = null;
    setPaused(false);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (dy > 90 && Math.abs(dx) < 60) return onClose(); // deslizar hacia abajo: cerrar
    if (Math.abs(dx) > 50) return dx < 0 ? next() : prev();
    if (Date.now() - p.t < 300) {
      const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
      if (e.clientX - r.left < r.width * 0.35) prev(); else next();
    }
  }

  const link = `${shareBase}#nota-${slide.postId}`;
  const wa = `https://wa.me/?text=${encodeURIComponent(`📸 ${t.whatsappPrefix}\n*${title}*\n${link}`)}`;
  const running = !still && !paused;

  return (
    <div role="dialog" aria-modal="true" aria-label={`${t.album}: ${title}`} className="fixed inset-0 z-[80] flex items-center justify-center gap-6 bg-[rgba(6,11,26,0.94)] backdrop-blur-md md:p-6">
      <style>{`@keyframes hg-fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}`}</style>
      <button type="button" onClick={prev} aria-label={t.prev} className="hidden h-12 w-12 flex-none items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 md:flex"><ChevronLeft size={24} aria-hidden /></button>

      <div className="relative h-full w-full overflow-hidden bg-black md:aspect-[9/16] md:h-[min(88vh,860px)] md:w-auto md:rounded-[26px] md:shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8)]">
        {/* fondo difuminado con la misma foto, para fotos horizontales */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={slide.thumb} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover opacity-50 blur-2xl" />
        <div className="absolute inset-0 touch-none select-none" onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => { press.current = null; setPaused(false); }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={slide.key} src={slide.src} alt={`${title} · ${t.photoOf.replace("{i}", String(nInPost)).replace("{n}", String(ofPost.length))}`}
            width={slide.w} height={slide.h} draggable={false} className="relative h-full w-full object-contain" />
        </div>
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.55),rgba(0,0,0,0)_22%,rgba(0,0,0,0)_55%,rgba(0,0,0,0.85))]" />

        {/* barras de avance del grupo */}
        <div className="absolute left-3 right-3 top-3 z-10 flex gap-1" aria-hidden>
          {group.slides.map((s, i) => (
            <span key={s.key} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/35">
              {i < pos.s && <span className="block h-full w-full bg-white" />}
              {i === pos.s && (
                <span key={`${pos.g}-${pos.s}`} onAnimationEnd={next} className="block h-full w-full origin-left bg-white"
                  style={still ? { transform: "scaleX(1)" } : { animation: `hg-fill ${DURATION}ms linear forwards`, animationPlayState: running ? "running" : "paused" }} />
              )}
            </span>
          ))}
        </div>

        {/* encabezado */}
        <div className="absolute left-4 right-3 top-7 z-10 flex items-center gap-3 text-white">
          <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full ring-2 ring-white/80" style={{ background: k.color }}>
            <k.icon size={18} aria-hidden />
          </span>
          <span className="min-w-0 leading-tight">
            <b className="block truncate text-sm">{t.kindsPlural[group.kind]}</b>
            <small className="text-xs text-white/75">{t.photoOf.replace("{i}", String(nInPost)).replace("{n}", String(ofPost.length))}</small>
          </span>
          {!still && (
            <button type="button" onClick={() => setPaused((v) => !v)} aria-label={paused ? t.play : t.pause} className="ml-auto flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/15">
              {paused ? <Play size={20} aria-hidden /> : <Pause size={20} aria-hidden />}
            </button>
          )}
          <button ref={closeRef} type="button" onClick={onClose} aria-label={t.close} className={`${still ? "ml-auto" : ""} flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/15`}>
            <X size={24} aria-hidden />
          </button>
        </div>

        {/* título y acciones */}
        <div className="absolute bottom-[86px] left-5 right-5 z-10 text-white">
          <a href={postHref(slide.postId)} onClick={onClose} className="block font-[family-name:var(--font-display)] text-[1.5rem] leading-tight hover:underline">{title}</a>
        </div>
        <div className="absolute bottom-4 left-4 right-4 z-10 flex gap-2.5">
          <a href={wa} target="_blank" rel="noopener noreferrer" className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#108043] text-[0.92rem] font-bold text-white">
            <WhatsAppIcon size={18} /> {t.share}
          </a>
          <a href={slide.src} download aria-label={t.downloadPhoto} className="flex h-12 w-12 flex-none items-center justify-center rounded-full border border-white/40 bg-white/15 text-white">
            <Download size={18} aria-hidden />
          </a>
        </div>
      </div>

      <button type="button" onClick={next} aria-label={t.next} className="hidden h-12 w-12 flex-none items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 md:flex"><ChevronRight size={24} aria-hidden /></button>

      {/* miniaturas de la publicación (computador) */}
      {ofPost.length > 1 && (
        <div className="hidden w-[260px] flex-none text-white xl:block">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/70">{t.album} · {t.photos.replace("{n}", String(ofPost.length))}</p>
          <div className="mt-3 grid max-h-[60vh] grid-cols-3 gap-2 overflow-y-auto p-1">
            {ofPost.map((s, i) => (
              <button key={s.key} type="button" onClick={() => setPos({ g: pos.g, s: group.slides.indexOf(s) })}
                aria-label={t.photoOf.replace("{i}", String(i + 1)).replace("{n}", String(ofPost.length))} aria-current={s.key === slide.key}
                className={`aspect-square overflow-hidden rounded-lg transition-opacity ${s.key === slide.key ? "opacity-100 outline outline-2 outline-offset-2 outline-gold" : "opacity-55 hover:opacity-90"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.thumb} alt="" loading="lazy" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
          {!still && <p className="mt-4 text-[13px] leading-relaxed text-white/65">{t.viewerHelp}</p>}
        </div>
      )}
    </div>
  );
}
