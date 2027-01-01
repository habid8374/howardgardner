"use client";

// Bilingüismo vivo: el título pasa al otro idioma a medida que se baja por la sección
// (o al tocarlo), y cada frase del día a día se voltea y se escucha en los dos idiomas.
import { useEffect, useRef, useState } from "react";
import { SpeakerHighIcon } from "@phosphor-icons/react";

type Frase = { id: string; es: string; en: string };

export function TituloDosIdiomas({ titulo, alterno, etiqueta, acento = "text-gold" }: { titulo: string[]; alterno: string[]; etiqueta: string; acento?: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  const [otro, setOtro] = useState(false);
  const manual = useRef(false);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const revisar = () => {
      raf = 0;
      if (manual.current) return;
      const y = el.getBoundingClientRect().top;
      // Cuando el título sube a la mitad superior de la pantalla, cambia de idioma
      setOtro(y < innerHeight * 0.18);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(revisar); };
    addEventListener("scroll", onScroll, { passive: true });
    return () => { removeEventListener("scroll", onScroll); cancelAnimationFrame(raf); };
  }, []);

  const linea = (p: string[], activo: boolean) => (
    <span aria-hidden className={`col-start-1 row-start-1 block transition duration-500 ease-out ${activo ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"}`}>
      {p[0]}<span className={acento}>{p[1]}</span>
    </span>
  );

  return (
    <h2 className="h-section mt-5">
      <span className="sr-only">{titulo.join("")}</span>
      <button ref={ref} type="button" onClick={() => { manual.current = true; setOtro((v) => !v); }} title={etiqueta}
        aria-label={etiqueta} className="grid cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold">
        {linea(titulo, !otro)}
        {linea(alterno, otro)}
      </button>
    </h2>
  );
}

// Onda de voz: barras con alturas propias de cada frase; mientras suena, se mueven con la voz real
const BARRAS = 30;
const alturas = (semilla: string) => {
  let n = 0;
  for (const c of semilla) n = (n * 31 + c.charCodeAt(0)) % 9973;
  return Array.from({ length: BARRAS }, (_, k) => {
    const envolvente = Math.sin((k / (BARRAS - 1)) * Math.PI) * 0.75 + 0.25;
    return +(0.18 + envolvente * (0.35 + 0.45 * Math.abs(Math.sin(k * 1.9 + n)))).toFixed(2);
  });
};

export function FrasesBilingues({ frases, lang, titulo, pista, escucharEn }: { frases: Frase[]; lang: "es" | "en"; titulo: string; pista: string; escucharEn: string }) {
  const otra = lang === "es" ? "en" : "es";
  const [vuelta, setVuelta] = useState<Record<string, boolean>>({});
  const [sonando, setSonando] = useState<string | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const ctx = useRef<AudioContext | null>(null);
  const raf = useRef(0);

  useEffect(() => () => { audio.current?.pause(); cancelAnimationFrame(raf.current); ctx.current?.close(); }, []);

  const apagar = (clave: string) => {
    cancelAnimationFrame(raf.current);
    document.querySelectorAll<HTMLElement>(`[data-onda="${clave}"] i`).forEach((b) => b.style.removeProperty("transform"));
  };

  const tocar = (f: Frase) => {
    const girada = !vuelta[f.id];
    setVuelta((v) => ({ ...v, [f.id]: girada }));
    const idioma = girada ? otra : lang;
    const clave = `${f.id}-${idioma}`;
    audio.current?.pause();
    document.querySelectorAll<HTMLElement>("[data-onda] i").forEach((b) => b.style.removeProperty("transform"));
    cancelAnimationFrame(raf.current);
    const a = new Audio(`/bilinguismo/voz/${idioma}-${f.id}.mp3`);
    audio.current = a;
    a.onended = () => { setSonando(null); apagar(clave); };

    // La onda sigue la voz de verdad (si el navegador lo permite y no se pidió reducir movimiento)
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      try {
        ctx.current ??= new AudioContext();
        const c = ctx.current;
        void c.resume();
        const analizador = c.createAnalyser();
        analizador.fftSize = 128;
        analizador.smoothingTimeConstant = 0.6;
        c.createMediaElementSource(a).connect(analizador);
        analizador.connect(c.destination);
        const datos = new Uint8Array(analizador.frequencyBinCount);
        const barras = () => document.querySelectorAll<HTMLElement>(`[data-onda="${clave}"] i`);
        const paso = () => {
          analizador.getByteFrequencyData(datos);
          barras().forEach((b, k) => {
            const centro = Math.abs(k - (BARRAS - 1) / 2) / (BARRAS / 2);
            const v = datos[2 + Math.floor((1 - centro) * 22)] / 255;
            b.style.transform = `scaleY(${(0.12 + v * 0.95).toFixed(3)})`;
          });
          raf.current = requestAnimationFrame(paso);
        };
        raf.current = requestAnimationFrame(paso);
      } catch { /* sin análisis de audio: la onda queda quieta */ }
    }
    a.play().then(() => setSonando(clave)).catch(() => { setSonando(null); apagar(clave); });
  };

  const NOMBRE = { es: "Español", en: "English" } as const;

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 className="font-display text-[1.45rem] leading-tight sm:text-[1.7rem]">{titulo}</h3>
        <p className="text-sm text-white/65">{pista}</p>
      </div>
      <ul className="-mx-5 mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3 [&::-webkit-scrollbar]:hidden">
        {frases.map((f) => {
          const girada = !!vuelta[f.id];
          const lado = (idioma: "es" | "en", atras: boolean) => {
            const clave = `${f.id}-${idioma}`;
            const vivo = sonando === clave;
            return (
              <span className={`frase-lado absolute inset-0 flex flex-col overflow-hidden rounded-[22px] p-5 ${atras
                ? "frase-atras bg-[linear-gradient(150deg,#f6e3ad_0%,#e3b23c_55%,#c99528_100%)] text-ink"
                : "bg-[linear-gradient(155deg,#1d3a86_0%,#12245a_45%,#0c1631_100%)] text-white ring-1 ring-inset ring-gold/25"}`}>
                <span className="flex items-center justify-between gap-3">
                  <span className={`text-[0.7rem] font-bold uppercase tracking-[0.16em] ${atras ? "text-ink/70" : "text-gold"}`}>{NOMBRE[idioma]}</span>
                  <span className={`grid h-9 w-9 place-items-center rounded-full ${atras ? "bg-ink text-gold" : "bg-gold text-ink"}`}>
                    <SpeakerHighIcon size={17} weight="fill" aria-hidden />
                  </span>
                </span>
                <span className="relative mt-4 flex-1">
                  <span className="font-display relative block text-[1.35rem] leading-[1.15] tracking-[-0.01em] sm:text-[1.5rem]">{f[idioma]}</span>
                </span>
                <span data-onda={clave} aria-hidden className={`onda mt-3 flex h-9 items-center gap-[3px] ${vivo ? "onda-viva" : ""}`}>
                  {alturas(clave).map((h, k) => (
                    <i key={k} style={{ "--h": h } as React.CSSProperties} className={`block h-full flex-1 rounded-full ${atras ? "bg-ink/70" : "bg-gold"}`} />
                  ))}
                </span>
              </span>
            );
          };
          return (
            <li key={f.id} className="w-[78%] flex-none snap-center sm:w-auto">
              <button type="button" onClick={() => tocar(f)} aria-label={`${f[lang]} · ${escucharEn} ${otra === "en" ? "inglés" : "Spanish"}: ${f[otra]}`}
                className={`frase relative block h-[11.5rem] w-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold sm:h-[12.5rem] ${girada ? "frase-girada" : ""}`}>
                <span className="frase-giro absolute inset-0">
                  {lado(lang, false)}
                  {lado(otra, true)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
