"use client";

// «Esta noche sobre Sabanalarga»: fase de la Luna, hora en que se oculta el sol y planetas que
// se verán esta noche. Se calcula en el equipo de quien visita, solo cuando se muestra por
// primera vez (el cálculo astronómico se carga aparte para no hacer pesado el menú).
import { useEffect, useState } from "react";
import { ChevronRight } from "@/components/iconos";
import LunaMes, { type LunaMesText } from "./LunaMes";
import { SABANALARGA } from "@/lib/estrellas";

export type CieloHoyText = {
  title: string; moon: string; sunset: string; tonight: string; none: string;
  phases: string[]; planets: Record<string, string>; dirs: string[]; open: string; luna: LunaMesText;
};
type Datos = { fase: number; luz: number; ocaso: string; planetas: string[] };

const TZ = "America/Bogota";

export function LunaFase({ fase, size = 44 }: { fase: number; size?: number }) {
  // fase en grados: 0 nueva, 90 cuarto creciente, 180 llena, 270 cuarto menguante
  const r = 20, k = Math.cos((fase * Math.PI) / 180); // 1 nueva … -1 llena
  const creciente = fase < 180;
  const rx = Math.abs(k) * r;
  const giba = k < 0; // más de la mitad iluminada
  const outer = creciente ? 1 : 0;
  const term = creciente ? (giba ? 1 : 0) : (giba ? 0 : 1);
  const d = `M0 ${-r} A${r} ${r} 0 0 ${outer} 0 ${r} A${rx} ${r} 0 0 ${term} 0 ${-r}Z`;
  return (
    <svg viewBox="-24 -24 48 48" width={size} height={size} aria-hidden className="flex-none">
      <circle r={r} fill="#1b2a55" />
      <path d={d} fill="#f3dfa6" />
      <circle r={r} fill="none" stroke="rgba(243,223,166,0.35)" strokeWidth="1" />
    </svg>
  );
}

function nombreFase(fase: number, phases: string[]) {
  return phases[Math.round(fase / 45) % 8];
}

export function useCieloHoy(active: boolean, lang: "es" | "en") {
  const [datos, setDatos] = useState<Datos | null>(null);
  useEffect(() => {
    if (!active || datos) return;
    let vivo = true;
    import("astronomy-engine").then((A) => {
      const ahora = new Date();
      const obs = new A.Observer(SABANALARGA.lat, SABANALARGA.lon, 20);
      const fase = A.MoonPhase(ahora);
      const luz = A.Illumination(A.Body.Moon, ahora).phase_fraction;
      // Medianoche de hoy en Colombia (UTC−5)
      const hoy = new Date(Date.UTC(ahora.getUTCFullYear(), ahora.getUTCMonth(), ahora.getUTCDate(), 5));
      if (hoy > ahora) hoy.setUTCDate(hoy.getUTCDate() - 1);
      const set = A.SearchRiseSet(A.Body.Sun, obs, -1, hoy, 1.2);
      const loc = lang === "es" ? "es-CO" : "en-US";
      const ocaso = set ? new Intl.DateTimeFormat(loc, { hour: "numeric", minute: "2-digit", timeZone: TZ }).format(set.date) : "";
      // Esta noche a las 8 p. m. (o ahora, si ya es de noche)
      const hora = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: TZ }).format(ahora));
      const noche = hora >= 19 || hora < 5 ? ahora : new Date(hoy.getTime() + 20 * 3600e3);
      const planetas: string[] = [];
      for (const [id, body] of [["venus", A.Body.Venus], ["jupiter", A.Body.Jupiter], ["saturno", A.Body.Saturn], ["marte", A.Body.Mars]] as const) {
        const eq = A.Equator(body, noche, obs, true, true);
        const h = A.Horizon(noche, obs, eq.ra, eq.dec, "normal");
        if (h.altitude > 10) planetas.push(`${id}:${Math.round(h.azimuth / 45) % 8}`);
      }
      if (vivo) setDatos({ fase, luz, ocaso, planetas });
    }).catch(() => {});
    return () => { vivo = false; };
  }, [active, datos, lang]);
  return datos;
}

export default function CieloHoy({ t, lang, active, variant = "panel" }: { t: CieloHoyText; lang: "es" | "en"; active: boolean; variant?: "panel" | "movil" }) {
  const d = useCieloHoy(active, lang);
  const [abierto, setAbierto] = useState(false);
  const lista = d?.planetas.map((p) => { const [id, dir] = p.split(":"); return `${t.planets[id]} (${t.dirs[Number(dir)]})`; });
  return (
    <>
      <button type="button" onClick={() => setAbierto(true)} aria-haspopup="dialog"
        className={`group relative block w-full rounded-2xl bg-white/[0.07] text-left ring-1 ring-white/10 transition-[background-color,box-shadow] hover:bg-white/[0.11] hover:ring-gold/60 focus-visible:ring-2 focus-visible:ring-gold ${variant === "panel" ? "mt-6 p-3.5" : "mt-4 p-3.5"}`}>
        <span className="flex items-center gap-2 font-[family-name:var(--font-mono-hud)] text-[0.6rem] uppercase tracking-[0.12em] text-gold">
          <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold opacity-60 motion-reduce:hidden" /><span className="relative inline-flex h-2 w-2 rounded-full bg-gold" /></span>
          {t.title}
        </span>
        {d ? (
          <>
            <span className="mt-2.5 flex items-center gap-3">
              <LunaFase fase={d.fase} />
              <span className="min-w-0">
                <b className="block text-[0.95rem] font-bold leading-tight text-white">{nombreFase(d.fase, t.phases)}</b>
                <small className="block text-[0.76rem] text-white/65">{t.moon} {Math.round(d.luz * 100)}% · {t.sunset} {d.ocaso}</small>
              </span>
            </span>
            <span className="mt-2.5 block border-t border-white/10 pt-2.5 text-[0.78rem] leading-snug text-white/75">
              <span className="text-white/55">{t.tonight} </span>{lista && lista.length ? lista.join(" · ") : t.none}
            </span>
            <span className="mt-2.5 flex items-center justify-between rounded-xl bg-gold/15 px-3 py-2 text-[0.8rem] font-bold text-gold-soft">
              {t.open} <ChevronRight size={16} aria-hidden className="transition-transform group-hover:translate-x-0.5" />
            </span>
          </>
        ) : (
          <span className="mt-2.5 block h-[78px] animate-pulse rounded-xl bg-white/[0.05]" />
        )}
      </button>
      <LunaMes open={abierto} onClose={() => setAbierto(false)} t={t.luna} lang={lang} />
    </>
  );
}
