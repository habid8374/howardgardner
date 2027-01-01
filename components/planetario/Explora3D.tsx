"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MinusIcon, PlusIcon, ArrowCounterClockwiseIcon, SpeakerHighIcon, StopIcon, XIcon, SunIcon, MoonIcon, RocketLaunchIcon, PlanetIcon } from "@phosphor-icons/react";
import type { Punto2D } from "./3d/comun";

type Item = { name: string; tag: string; text: string };
export type Explora3DText = {
  eyebrow: string; title: string; lead: string;
  tabs: { luna: string; galaxia: string; sistema: string };
  hint: string; listen: string; stop: string; zoomIn: string; zoomOut: string; reset: string; close: string;
  luzHoy: string; luzCompleta: string; viaje: string; seguir: string; loading: string; noWebgl: string; points: string; credit: string;
  luna: { intro: string; items: Record<string, Item> };
  galaxia: { intro: string; items: Record<string, Item> };
  sistema: { intro: string; items: Record<string, Item> };
};

type Modo = "luna" | "galaxia" | "sistema";
type Motor = { ir: (id: string) => void; zoom: (f: number) => void; inicio: () => void; destruir: () => void; luz?: (hoy: boolean) => void; viaje?: () => number };

const ORDEN: Record<Modo, string[]> = {
  luna: ["apolo", "tycho", "copernico", "mares", "polo", "oculto"],
  galaxia: ["aqui", "centro", "perseo", "escudo", "halo"],
  sistema: ["sol", "mercurio", "venus", "tierra", "marte", "jupiter", "saturno", "urano", "neptuno"],
};
const PREFIJO: Record<Modo, string> = { luna: "luna", galaxia: "gal", sistema: "ss" };
const CUERPOS = { mercurio: "Mercury", venus: "Venus", tierra: "Earth", marte: "Mars", jupiter: "Jupiter", saturno: "Saturn", urano: "Uranus", neptuno: "Neptune" } as const;

export default function Explora3D({ t, lang }: { t: Explora3DText; lang: "es" | "en" }) {
  const seccion = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const marcas = useRef<Record<string, HTMLButtonElement | null>>({});
  const motor = useRef<Motor | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const ficha = useRef<HTMLDivElement>(null);

  const [cerca, setCerca] = useState(false);
  const [modo, setModo] = useState<Modo>("luna");
  const [sel, setSel] = useState<string | null>(null);
  const [listo, setListo] = useState(false);
  const [falla, setFalla] = useState(false);
  const [hoy, setHoy] = useState(false);
  const [sonando, setSonando] = useState(false);
  const [llego, setLlego] = useState(false);
  const espera = useRef<number | undefined>(undefined);

  // Se prepara el 3D solo cuando la sección está por aparecer
  useEffect(() => {
    const el = seccion.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setCerca(true); io.disconnect(); } }, { rootMargin: "300px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const moverMarcas = useCallback((p: Record<string, Punto2D>) => {
    for (const [id, q] of Object.entries(p)) {
      const b = marcas.current[id];
      if (!b) continue;
      b.style.transform = `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px)`;
      b.dataset.visible = q.visible ? "1" : "0";
    }
  }, []);

  // Un solo contexto 3D a la vez: al cambiar de pestaña se destruye el anterior
  useEffect(() => {
    if (!cerca || !canvas.current) return;
    let vivo = true;
    const cv = canvas.current;
    const movil = matchMedia("(max-width: 767px), (pointer: coarse)").matches;
    const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
    (async () => {
      try {
        if (modo === "luna") {
          const [{ montarLuna }, astro] = await Promise.all([import("./3d/luna"), import("astronomy-engine")]);
          if (!vivo) return;
          motor.current = montarLuna(cv, { movil, quieto, fase: astro.MoonPhase(new Date()), onPuntos: moverMarcas, onListo: () => vivo && setListo(true) });
        } else if (modo === "galaxia") {
          const { montarGalaxia } = await import("./3d/galaxia");
          if (!vivo) return;
          motor.current = montarGalaxia(cv, { movil, quieto, onPuntos: moverMarcas, onListo: () => vivo && setListo(true) });
        } else {
          const [{ montarSistema }, astro] = await Promise.all([import("./3d/sistema"), import("astronomy-engine")]);
          if (!vivo) return;
          // Posición real de hoy de cada planeta alrededor del Sol (longitud en el plano de las órbitas)
          const hoy = new Date();
          const angulos: Record<string, number> = {};
          for (const [id, b] of Object.entries(CUERPOS)) angulos[id] = astro.Ecliptic(astro.HelioVector(astro.Body[b], hoy)).elon;
          motor.current = montarSistema(cv, { movil, quieto, angulos, onPuntos: moverMarcas, onListo: () => vivo && setListo(true) });
        }
      } catch {
        if (vivo) setFalla(true);
      }
    })();
    return () => {
      vivo = false;
      motor.current?.destruir();
      motor.current = null;
    };
  }, [cerca, modo, moverMarcas]);

  useEffect(() => () => { audio.current?.pause(); clearTimeout(espera.current); }, []);

  const parar = () => { audio.current?.pause(); setSonando(false); };

  const cambiar = (m: Modo) => {
    if (m === modo) return;
    parar();
    setSel(null);
    setHoy(false);
    setListo(false);
    setFalla(false);
    setLlego(false);
    clearTimeout(espera.current);
    setModo(m);
  };

  const elegir = (id: string) => {
    parar();
    setSel(id);
    motor.current?.ir(id);
    // En celular la ficha queda debajo de la escena: se acerca a la vista sin perder el 3D
    setTimeout(() => ficha.current?.scrollIntoView({ block: "end", behavior: "smooth" }), 80);
  };

  const escuchar = () => {
    if (!sel) return;
    if (sonando) { parar(); return; }
    audio.current?.pause();
    const a = new Audio(`/planetario/voz/${lang}-${PREFIJO[modo]}-${sel}.mp3`);
    a.onended = () => setSonando(false);
    audio.current = a;
    a.play().then(() => setSonando(true)).catch(() => setSonando(false));
  };

  const datos = t[modo];
  const item = sel ? datos.items[sel] : null;
  const boton = "grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/15 backdrop-blur transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-gold";

  return (
    <section ref={seccion} id="explora" className="section relative overflow-hidden border-t border-white/10 bg-[#060b1c] text-white">
      <div className="wrap">
        <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:items-end">
          <div>
            <p className="eyebrow text-gold">{t.eyebrow}</p>
            <h2 className="h-section mt-5 max-w-2xl">{t.title}</h2>
          </div>
          <p className="lead max-w-xl text-white/75">{t.lead}</p>
        </div>

        <div role="tablist" aria-label={t.eyebrow} className="mt-10 flex w-fit max-w-full overflow-x-auto rounded-full bg-white/[0.06] p-1 ring-1 ring-white/10">
          {(["luna", "galaxia", "sistema"] as Modo[]).map((m) => (
            <button key={m} role="tab" aria-selected={modo === m} aria-controls="explora-escena" onClick={() => cambiar(m)}
              className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-2.5 text-sm font-semibold transition sm:px-5 ${modo === m ? "bg-gold text-ink" : "text-white/75 hover:text-white"}`}>
              {t.tabs[m]}
            </button>
          ))}
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div id="explora-escena" role="tabpanel" className={`relative overflow-hidden rounded-[28px] ${item ? "h-[40svh] min-h-[250px]" : "h-[68svh] min-h-[360px]"} [@media(max-height:500px)]:h-[calc(100svh-150px)] [@media(max-height:500px)]:min-h-[220px] bg-[radial-gradient(ellipse_at_center,#0f1d46_0%,#060b1c_70%)] ring-1 ring-white/10 lg:h-[min(74svh,700px)]`}>
            <canvas ref={canvas} key={modo} className="absolute inset-0 h-full w-full touch-none" aria-label={`${t.tabs[modo]}. ${datos.intro}`} role="img" />

            {/* Puntos tocables sobre el 3D */}
            <div className="pointer-events-none absolute inset-0">
              {ORDEN[modo].map((id) => (
                <button key={`${modo}-${id}`} ref={(el) => { marcas.current[id] = el; }} data-visible="0" onClick={() => elegir(id)}
                  aria-label={datos.items[id].name}
                  className="marca-3d group pointer-events-auto absolute left-0 top-0 -ml-[22px] -mt-[22px] grid h-11 w-11 place-items-center rounded-full">
                  {modo === "sistema" ? (
                    <span className={`block h-7 w-7 rounded-full ring-2 transition ${sel === id ? "ring-gold" : "ring-white/40 group-hover:ring-gold"}`} />
                  ) : (
                    <span className={`block h-3.5 w-3.5 rounded-full ring-2 transition ${sel === id ? "bg-gold ring-gold-soft" : "bg-white/90 ring-gold/80 group-hover:bg-gold"} ${id === "aqui" ? "bg-gold" : ""}`} />
                  )}
                  <span className="pointer-events-none absolute left-10 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-ink/80 px-2.5 py-1 text-xs font-semibold text-white ring-1 ring-white/15 backdrop-blur max-sm:hidden [@media(max-height:500px)]:hidden">
                    {datos.items[id].name}
                  </span>
                </button>
              ))}
            </div>

            {!listo && !falla && (
              <p className="absolute inset-0 grid place-items-center text-sm text-white/70" aria-live="polite">{t.loading}</p>
            )}
            {falla && <p className="absolute inset-0 grid place-items-center px-8 text-center text-white/80">{t.noWebgl}</p>}

            <div className="absolute right-3 top-3 flex flex-col gap-2">
              <button type="button" className={boton} aria-label={t.zoomIn} title={t.zoomIn} onClick={() => motor.current?.zoom(0.75)}><PlusIcon size={20} weight="bold" /></button>
              <button type="button" className={boton} aria-label={t.zoomOut} title={t.zoomOut} onClick={() => motor.current?.zoom(1.33)}><MinusIcon size={20} weight="bold" /></button>
              <button type="button" className={boton} aria-label={t.reset} title={t.reset} onClick={() => { setSel(null); parar(); motor.current?.inicio(); }}><ArrowCounterClockwiseIcon size={20} weight="bold" /></button>
            </div>

            <div className="absolute left-3 top-3 flex flex-wrap gap-2">
              {modo === "luna" ? (
                <button type="button" aria-pressed={hoy} onClick={() => { const v = !hoy; setHoy(v); motor.current?.luz?.(v); if (v) { setSel(null); parar(); motor.current?.inicio(); } }}
                  className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2.5 text-sm font-semibold ring-1 ring-white/15 backdrop-blur transition hover:bg-white/20">
                  {hoy ? <SunIcon size={18} weight="duotone" /> : <MoonIcon size={18} weight="duotone" />}
                  {hoy ? t.luzCompleta : t.luzHoy}
                </button>
              ) : (
                modo === "galaxia" && (llego ? (
                  <button type="button" onClick={() => cambiar("sistema")}
                    className="inline-flex items-center gap-2 rounded-full bg-gold px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-gold-soft">
                    <PlanetIcon size={18} weight="duotone" />
                    {t.seguir}
                  </button>
                ) : (
                  <button type="button" onClick={() => {
                    setSel(null); parar(); clearTimeout(espera.current);
                    const ms = motor.current?.viaje?.() ?? 0;
                    espera.current = window.setTimeout(() => setLlego(true), ms);
                  }}
                    className="inline-flex items-center gap-2 rounded-full bg-gold px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-gold-soft">
                    <RocketLaunchIcon size={18} weight="duotone" />
                    {t.viaje}
                  </button>
                ))
              )}
            </div>

            <p className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-ink/60 px-3 py-1.5 text-xs text-white/70 backdrop-blur max-sm:hidden">{t.hint}</p>

            {/* Ficha del punto elegido (en celular va sobre la escena) */}
            {item && (
              <div className="absolute bottom-3 right-3 top-3 hidden w-[min(46%,380px)] overflow-y-auto rounded-[22px] bg-ink/90 p-5 ring-1 ring-white/15 backdrop-blur [@media(max-height:500px)]:block lg:!hidden">
                <Ficha item={item} t={t} sonando={sonando} escuchar={escuchar} cerrar={() => { setSel(null); parar(); }} />
              </div>
            )}
          </div>

          {item && (
            <div ref={ficha} className="scroll-mb-24 rounded-[22px] bg-white/[0.06] p-4 ring-1 ring-white/12 lg:hidden [@media(max-height:500px)]:hidden" aria-live="polite">
              <Ficha item={item} t={t} sonando={sonando} escuchar={escuchar} cerrar={() => { setSel(null); parar(); }} />
            </div>
          )}

          <aside className="flex flex-col gap-4">
            <div className="hidden rounded-[24px] bg-white/[0.05] p-6 ring-1 ring-white/10 lg:block" aria-live="polite">
              {item ? (
                <Ficha item={item} t={t} sonando={sonando} escuchar={escuchar} cerrar={() => { setSel(null); parar(); }} />
              ) : (
                <p className="text-[0.95rem] leading-relaxed text-white/80">{datos.intro}</p>
              )}
            </div>
            <p className="text-sm text-white/75 lg:hidden">{datos.intro}</p>
            <div>
              <p className="mono-hud text-xs uppercase tracking-[0.18em] text-white/50">{t.points}</p>
              <ul className="mt-3 grid gap-2 max-lg:grid-cols-2">
                {ORDEN[modo].map((id) => (
                  <li key={id}>
                    <button type="button" onClick={() => elegir(id)} aria-pressed={sel === id}
                      className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm transition ring-1 ${sel === id ? "bg-gold/15 text-white ring-gold/60" : "bg-white/[0.04] text-white/80 ring-white/10 hover:bg-white/[0.08]"}`}>
                      <span className={`h-2 w-2 shrink-0 rounded-full ${sel === id ? "bg-gold" : "bg-white/50"}`} />
                      <span className="font-semibold">{datos.items[id].name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
        <p className="mt-6 max-w-3xl text-xs leading-relaxed text-white/45">{t.credit}</p>
      </div>
    </section>
  );
}

function Ficha({ item, t, sonando, escuchar, cerrar }: { item: Item; t: Explora3DText; sonando: boolean; escuchar: () => void; cerrar: () => void }) {
  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="mono-hud text-xs uppercase tracking-[0.16em] text-gold">{item.tag}</p>
          <h3 className="font-display mt-1.5 text-2xl leading-tight">{item.name}</h3>
        </div>
        <button type="button" onClick={cerrar} aria-label={t.close} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-white/70 ring-1 ring-white/15 hover:text-white">
          <XIcon size={16} weight="bold" />
        </button>
      </div>
      <p className="mt-3 text-[0.95rem] leading-relaxed text-white/80 ">{item.text}</p>
      <button type="button" onClick={escuchar}
        className="mt-4 inline-flex items-center gap-2 rounded-full bg-gold px-4 py-2 text-sm font-semibold text-ink transition hover:bg-gold-soft">
        {sonando ? <StopIcon size={16} weight="fill" /> : <SpeakerHighIcon size={16} weight="duotone" />}
        {sonando ? t.stop : t.listen}
      </button>
    </div>
  );
}
