"use client";

// Prototipo (página de prueba /hero-prueba): hero a pantalla completa con fotos de lado
// a lado. Cada foto se acerca muy despacio mientras se muestra y pasa a la siguiente con
// un fundido. El texto va abajo a la izquierda sobre un degradado azul. Con «reducir
// movimiento» las fotos quedan quietas y no hay avance automático.

import Image from "next/image";
import Link from "next/link";
import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import { MessageCircle, Pause, Play } from "lucide-react";

export type SlideCine = {
  id: string;
  tab: string; // nombre corto para la pestaña de abajo
  badge: string;
  title: readonly string[]; // [antes, resaltado en oro, después]
  lead: string;
  image: string;
  alt: string;
  position?: string; // encuadre (object-position) en computador
  positionMobile?: string; // encuadre en celular (vertical)
  primary: { label: string; href: string; external?: boolean };
  secondary: { label: string; href: string; external?: boolean };
};

const INTERVAL = 7000;
const reducedQuery = "(prefers-reduced-motion: reduce)";
const subscribeReduced = (cb: () => void) => {
  const m = window.matchMedia(reducedQuery);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const getReduced = () => window.matchMedia(reducedQuery).matches;

function Cta({ c, primary }: { c: SlideCine["primary"]; primary?: boolean }) {
  const cls = primary
    ? "btn btn-primary"
    : "btn btn-ghost max-sm:min-h-11 max-sm:border-0 max-sm:py-0 max-sm:underline max-sm:decoration-white/40 max-sm:underline-offset-4";
  if (c.external)
    return (
      <a href={c.href} target="_blank" rel="noopener noreferrer" className={cls}>
        <MessageCircle size={18} aria-hidden /> {c.label}
      </a>
    );
  return <Link href={c.href} className={cls}>{c.label}</Link>;
}

export default function HeroCinematico({
  h1, slides, stats, labels,
}: {
  h1: string;
  slides: SlideCine[];
  stats: readonly (readonly string[])[];
  labels: { label: string; of: string; pause: string; play: string; goTo: string };
}) {
  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const reduced = useSyncExternalStore(subscribeReduced, getReduced, () => false);
  const touchX = useRef<number | null>(null);
  const n = slides.length;
  const go = useCallback((i: number) => setIndex(((i % n) + n) % n), [n]);
  const stopped = userPaused || reduced;
  const paused = stopped || hover;
  const s = slides[index];

  return (
    <section
      id="inicio"
      aria-roledescription="carousel"
      aria-label={labels.label}
      className="relative h-[100svh] min-h-[600px] overflow-hidden bg-ink text-white"
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
      }}
    >
      <style>{`
        @keyframes hc-kb { from { transform: scale(1.02) translate3d(0,0,0); } to { transform: scale(1.12) translate3d(var(--kx), var(--ky), 0); } }
        @keyframes hc-in { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
        .hc-layer { opacity: 0; transition: opacity 1400ms cubic-bezier(0.23,1,0.32,1); }
        .hc-layer[data-active] { opacity: 1; }
        .hc-layer img { transform: scale(1.02); }
        .hc-layer[data-active] img { animation: hc-kb ${INTERVAL + 1600}ms linear both; }
        .hc-in { animation: hc-in 900ms cubic-bezier(0.23,1,0.32,1) both; animation-delay: var(--d, 0ms); }
        @keyframes hc-bar { from { width: 0; } to { width: 100%; } }
        .hc-bar { animation: hc-bar linear both; }
        @media (prefers-reduced-motion: reduce) {
          .hc-layer, .hc-layer[data-active] img, .hc-in { animation: none !important; transition: none; transform: none; }
        }
      `}</style>
      <h1 className="sr-only">{h1}</h1>

      {/* fotos de lado a lado */}
      {slides.map((sl, i) => (
        <div key={sl.id} aria-hidden={i !== index} data-active={i === index || undefined} className="hc-layer absolute inset-x-0 top-0 h-[60svh] lg:inset-0 lg:h-auto">
          <Image
            src={sl.image} alt={sl.alt} fill sizes="100vw" quality={80}
            fetchPriority={i === 0 ? "high" : "low"} loading={i === 0 ? undefined : "eager"}
            className="object-cover [object-position:var(--pm)] lg:[object-position:var(--pd)]"
            style={{
              "--pd": sl.position ?? "50% 50%",
              "--pm": sl.positionMobile ?? sl.position ?? "50% 50%",
              "--kx": i % 2 ? "-1.5%" : "1.5%",
              "--ky": i % 3 ? "-1%" : "1%",
            } as React.CSSProperties}
          />
        </div>
      ))}

      {/* degradados: arriba para el menú, a la izquierda y abajo para el texto */}
      <div aria-hidden className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-ink/80 to-transparent" />
      <div aria-hidden className="absolute inset-0 hidden bg-[linear-gradient(90deg,rgba(12,22,49,0.88)_0%,rgba(12,22,49,0.6)_34%,rgba(12,22,49,0.1)_62%,rgba(12,22,49,0)_75%)] lg:block" />
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(0deg,var(--ink)_0%,var(--ink)_40%,rgba(12,22,49,0.8)_50%,rgba(12,22,49,0.25)_60%,rgba(12,22,49,0)_70%)] lg:bg-[linear-gradient(0deg,rgba(12,22,49,0.95)_0%,rgba(12,22,49,0.55)_22%,rgba(12,22,49,0)_45%)]" />

      <div className="wrap relative z-10 flex h-full flex-col justify-end pb-[96px] md:pb-8">
        {/* texto de la foto activa */}
        <div key={s.id} className="max-w-[44rem]">
          <p className="hc-in inline-flex items-center gap-2 rounded-full border border-gold/50 bg-ink/40 px-3.5 py-1.5 text-[0.72rem] font-bold uppercase tracking-[0.18em] text-gold backdrop-blur-sm" style={{ "--d": "100ms" } as React.CSSProperties}>
            <span className="h-1.5 w-1.5 rounded-full bg-gold" aria-hidden /> {s.badge}
          </p>
          <h2 className="hc-in h-display mt-4 lg:mt-5 text-[clamp(2.1rem,6.2vw,5.6rem)] leading-[0.98] text-balance [text-shadow:0_2px_30px_rgba(12,22,49,0.45)]" style={{ "--d": "200ms" } as React.CSSProperties}>
            {s.title[0]}<em className="not-italic text-gold">{s.title[1]}</em>{s.title[2]}
          </h2>
          <p className="hc-in lead mt-5 max-w-[36rem] text-white/85 max-sm:line-clamp-2 max-sm:text-[0.95rem] max-sm:leading-relaxed" style={{ "--d": "300ms" } as React.CSSProperties}>{s.lead}</p>
          <div className="hc-in mt-5 flex flex-col gap-1 sm:flex-row sm:gap-3" style={{ "--d": "400ms" } as React.CSSProperties}>
            <Cta c={s.primary} primary />
            <Cta c={s.secondary} />
          </div>
        </div>

        {/* pestañas con avance + cifras */}
        <div
          className="mt-4 flex items-end justify-between gap-6 border-t border-white/20 pt-3 md:pt-4 lg:mt-12"
          onMouseEnter={() => setHover(true)}
          onMouseLeave={() => setHover(false)}
        >
          <div className="flex flex-1 items-center gap-3 lg:gap-6">
            <button
              type="button" onClick={() => setUserPaused((p) => !p)}
              aria-label={stopped ? labels.play : labels.pause} aria-pressed={userPaused}
              className="hero-ctl flex-none"
            >
              {stopped ? <Play size={16} aria-hidden /> : <Pause size={16} aria-hidden />}
            </button>
            <div className="grid flex-1 grid-cols-5 gap-2 lg:max-w-[720px] lg:gap-5">
              {slides.map((sl, i) => (
                <button
                  key={sl.id} type="button" onClick={() => go(i)}
                  aria-label={`${labels.goTo} ${i + 1}: ${sl.tab}`} aria-current={i === index || undefined}
                  className="group flex min-h-11 flex-col justify-center gap-2 text-left"
                >
                  <span className="relative block h-[3px] overflow-hidden rounded-full bg-white/25">
                    {i === index ? (
                      <span
                        key={`${index}-${stopped}`}
                        className="hc-bar absolute inset-y-0 left-0 bg-gold"
                        style={{
                          animationDuration: `${INTERVAL}ms`,
                          animationPlayState: paused ? "paused" : "running",
                          ...(stopped ? { animationName: "none", width: "100%" } : null),
                        }}
                        onAnimationEnd={() => go(index + 1)}
                      />
                    ) : (
                      i < index && <span className="absolute inset-0 bg-white/50" />
                    )}
                  </span>
                  <span className={`hidden text-[0.8rem] font-semibold transition-colors lg:block ${i === index ? "text-white" : "text-white/55 group-hover:text-white/85"}`}>
                    <span className="mr-1.5 text-gold/80 tabular-nums">0{i + 1}</span>{sl.tab}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <dl className="hidden flex-none gap-8 xl:flex">
            {stats.map(([num, l]) => (
              <div key={l} className="flex items-baseline gap-2">
                <dt className="sr-only">{l}</dt>
                <dd className="h-display text-[2rem] leading-none text-gold">{num}</dd>
                <dd className="max-w-[7rem] text-[0.8rem] leading-snug text-white/75">{l}</dd>
              </div>
            ))}
          </dl>
        </div>
        <p className="sr-only" aria-live={paused ? "polite" : "off"} aria-atomic>
          {index + 1} {labels.of} {n}: {s.title.join("")}
        </p>
      </div>
    </section>
  );
}
