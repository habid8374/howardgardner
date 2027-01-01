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

export function FrasesBilingues({ frases, lang, titulo, pista, escucharEn }: { frases: Frase[]; lang: "es" | "en"; titulo: string; pista: string; escucharEn: string }) {
  const otra = lang === "es" ? "en" : "es";
  const [vuelta, setVuelta] = useState<Record<string, boolean>>({});
  const [sonando, setSonando] = useState<string | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => () => audio.current?.pause(), []);

  const tocar = (f: Frase) => {
    const girada = !vuelta[f.id];
    setVuelta((v) => ({ ...v, [f.id]: girada }));
    const idioma = girada ? otra : lang;
    audio.current?.pause();
    const a = new Audio(`/bilinguismo/voz/${idioma}-${f.id}.mp3`);
    a.onended = () => setSonando(null);
    audio.current = a;
    a.play().then(() => setSonando(f.id)).catch(() => setSonando(null));
  };

  const NOMBRE = { es: "ES", en: "EN" } as const;

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 className="font-display text-[1.45rem] leading-tight sm:text-[1.7rem]">{titulo}</h3>
        <p className="text-sm text-white/65">{pista}</p>
      </div>
      <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        {frases.map((f, i) => {
          const girada = !!vuelta[f.id];
          const lado = (idioma: "es" | "en", atras: boolean) => (
            <span className={`frase-lado absolute inset-0 flex flex-col justify-between rounded-[20px] p-4 sm:p-5 ${atras ? "frase-atras bg-gold text-ink" : "bg-[#fbf7ec] text-ink shadow-[0_14px_28px_-16px_rgba(0,0,0,0.55)]"}`}>
              <span className="flex items-center justify-between">
                <span className={`rounded-full px-2 py-0.5 text-[0.7rem] font-bold tracking-wide ${atras ? "bg-ink/10" : "bg-navy text-white"}`}>{NOMBRE[idioma]}</span>
                <SpeakerHighIcon size={18} weight={sonando === f.id && girada === atras ? "fill" : "duotone"} aria-hidden />
              </span>
              <span className="font-display text-[1.05rem] leading-snug sm:text-[1.3rem]">{f[idioma]}</span>
            </span>
          );
          return (
            <li key={f.id} className={i % 3 === 0 ? "-rotate-[1.2deg]" : i % 3 === 1 ? "rotate-[0.8deg]" : "-rotate-[0.4deg]"}>
              <button type="button" onClick={() => tocar(f)} aria-label={`${f[lang]} · ${escucharEn} ${otra === "en" ? "inglés" : "Spanish"}: ${f[otra]}`}
                className={`frase relative block aspect-[4/3] w-full sm:aspect-auto sm:h-36 lg:h-40 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${girada ? "frase-girada" : ""}`}>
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
