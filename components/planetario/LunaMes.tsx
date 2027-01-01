"use client";

// «La Luna este mes»: calendario con la Luna de cada noche, próximas fases y la salida y
// puesta de la Luna de hoy en Sabanalarga. Todo se calcula en el equipo de quien visita.
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Star, X } from "@/components/iconos";
import { href, type Lang } from "@/lib/i18n";
import { SABANALARGA } from "@/lib/estrellas";
import { LunaFase } from "./CieloHoy";

export type LunaMesText = {
  title: string; today: string; quarters: string[]; next: string; rise: string; set: string; tonight: string;
  cta: string; close: string; prev: string; nextMonth: string; days: string[]; lit: string;
};
type Mes = {
  y: number; m: number; first: number; dias: { d: number; fase: number; luz: number; cuarto?: number }[];
  proximas: { q: number; fecha: string }[]; sale: string; oculta: string; hoyD: number | null;
};

const TZ = "America/Bogota";

export default function LunaMes({ open, onClose, t, lang }: { open: boolean; onClose: () => void; t: LunaMesText; lang: Lang }) {
  const ref = useRef<HTMLDialogElement>(null);
  const tid = useId();
  const enCliente = useSyncExternalStore(() => () => {}, () => true, () => false);
  const [offset, setOffset] = useState(0);
  const [mes, setMes] = useState<Mes | null>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let vivo = true;
    import("astronomy-engine").then((A) => {
      const loc = lang === "es" ? "es-CO" : "en-US";
      const ahora = new Date();
      const co = new Date(ahora.getTime() - 5 * 3600e3); // fecha en Colombia
      const y0 = co.getUTCFullYear(), m0 = co.getUTCMonth() + offset;
      const base = new Date(Date.UTC(y0, m0, 1));
      const y = base.getUTCFullYear(), m = base.getUTCMonth();
      const nDias = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
      const first = (new Date(Date.UTC(y, m, 1)).getUTCDay() + (lang === "es" ? 6 : 0)) % 7;
      const dias: Mes["dias"] = [];
      for (let d = 1; d <= nDias; d++) {
        const noche = new Date(Date.UTC(y, m, d + 1, 1)); // 8 p. m. en Colombia
        dias.push({ d, fase: A.MoonPhase(noche), luz: A.Illumination(A.Body.Moon, noche).phase_fraction });
      }
      // Fases principales del mes, marcadas en su día
      let q = A.SearchMoonQuarter(new Date(Date.UTC(y, m, 1, 5)));
      const finMes = new Date(Date.UTC(y, m + 1, 1, 5));
      while (q.time.date < finMes) {
        const dia = new Date(q.time.date.getTime() - 5 * 3600e3).getUTCDate();
        dias[dia - 1].cuarto = q.quarter;
        q = A.NextMoonQuarter(q);
      }
      // Próximas cuatro fases desde hoy
      const fmt = new Intl.DateTimeFormat(loc, { weekday: "short", day: "numeric", month: "short", timeZone: TZ });
      const proximas: Mes["proximas"] = [];
      let p = A.SearchMoonQuarter(ahora);
      for (let i = 0; i < 4; i++) { proximas.push({ q: p.quarter, fecha: fmt.format(p.time.date) }); p = A.NextMoonQuarter(p); }
      // Salida y puesta de la Luna hoy
      const obs = new A.Observer(SABANALARGA.lat, SABANALARGA.lon, 20);
      const hoy0 = new Date(Date.UTC(co.getUTCFullYear(), co.getUTCMonth(), co.getUTCDate(), 5));
      const hf = new Intl.DateTimeFormat(loc, { hour: "numeric", minute: "2-digit", timeZone: TZ });
      const sr = A.SearchRiseSet(A.Body.Moon, obs, 1, hoy0, 1);
      const ss = A.SearchRiseSet(A.Body.Moon, obs, -1, hoy0, 1);
      const hoyD = offset === 0 ? co.getUTCDate() : null;
      if (vivo) setMes({ y, m, first, dias, proximas, sale: sr ? hf.format(sr.date) : "—", oculta: ss ? hf.format(ss.date) : "—", hoyD });
    }).catch(() => {});
    return () => { vivo = false; };
  }, [open, offset, lang]);

  const titulo = mes ? new Intl.DateTimeFormat(lang === "es" ? "es-CO" : "en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(mes.y, mes.m, 15))) : "";
  const hoy = mes?.hoyD ? mes.dias[mes.hoyD - 1] : null;

  if (!enCliente) return null;
  return createPortal(
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }}
      aria-labelledby={tid}
      className="luna-mes m-auto w-[min(560px,calc(100vw-24px))] max-h-[calc(100dvh-24px)] overflow-y-auto rounded-[26px] bg-ink p-0 text-white shadow-[0_40px_80px_-20px_rgba(0,0,0,0.8)] ring-1 ring-white/10 backdrop:bg-[#050a18]/75 backdrop:backdrop-blur-sm">
      <div className="p-5 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-[family-name:var(--font-mono-hud)] text-[0.62rem] uppercase tracking-[0.14em] text-gold">Sabanalarga</p>
            <h2 id={tid} className="mt-1 font-[family-name:var(--font-display)] text-[1.7rem] leading-tight">{t.title}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label={t.close} className="-mr-2 -mt-1 grid h-11 w-11 flex-none place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"><X size={22} aria-hidden /></button>
        </div>

        {hoy && (
          <div className="mt-4 flex items-center gap-4 rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10">
            <LunaFase fase={hoy.fase} size={64} />
            <div className="min-w-0 text-sm">
              <b className="block text-[1rem] text-white">{t.tonight}</b>
              <span className="block text-white/70">{t.lit} {Math.round(hoy.luz * 100)}%</span>
              <span className="block text-white/70">{t.rise} {mes?.sale} · {t.set} {mes?.oculta}</span>
            </div>
          </div>
        )}

        <div className="mt-5 flex items-center justify-between">
          <button type="button" onClick={() => setOffset((o) => o - 1)} aria-label={t.prev} className="grid h-10 w-10 place-items-center rounded-full text-white/80 ring-1 ring-white/15 hover:ring-gold"><ChevronLeft size={18} aria-hidden /></button>
          <p className="font-[family-name:var(--font-display)] text-[1.15rem] first-letter:uppercase" aria-live="polite">{titulo}</p>
          <button type="button" onClick={() => setOffset((o) => o + 1)} aria-label={t.nextMonth} className="grid h-10 w-10 place-items-center rounded-full text-white/80 ring-1 ring-white/15 hover:ring-gold"><ChevronRight size={18} aria-hidden /></button>
        </div>

        <div className="mt-3 grid grid-cols-7 gap-1 text-center" role="grid" aria-label={titulo}>
          {t.days.map((d, i) => <span key={i} className="pb-1 font-[family-name:var(--font-mono-hud)] text-[0.6rem] uppercase text-white/45">{d}</span>)}
          {mes ? (
            <>
              {Array.from({ length: mes.first }, (_, i) => <span key={`v${i}`} />)}
              {mes.dias.map((d) => (
                <div key={d.d} title={d.cuarto !== undefined ? t.quarters[d.cuarto] : undefined}
                  className={`flex flex-col items-center gap-0.5 rounded-xl py-1.5 ${mes.hoyD === d.d ? "bg-gold/15 ring-1 ring-gold" : d.cuarto !== undefined ? "bg-white/[0.06]" : ""}`}>
                  <span className={`text-[0.66rem] ${mes.hoyD === d.d ? "font-bold text-gold" : "text-white/60"}`}>{d.d}</span>
                  <LunaFase fase={d.fase} size={26} />
                  {d.cuarto !== undefined && <span className="h-1 w-1 rounded-full bg-gold" aria-hidden />}
                </div>
              ))}
            </>
          ) : (
            <div className="col-span-7 h-[260px] animate-pulse rounded-xl bg-white/[0.04]" />
          )}
        </div>

        {mes && (
          <>
            <p className="mt-5 font-[family-name:var(--font-mono-hud)] text-[0.62rem] uppercase tracking-[0.14em] text-gold">{t.next}</p>
            <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {mes.proximas.map((p) => (
                <li key={p.fecha + p.q} className="flex items-center gap-2.5 rounded-xl bg-white/[0.06] p-2.5 ring-1 ring-white/10 sm:flex-col sm:text-center">
                  <LunaFase fase={p.q * 90} size={30} />
                  <span className="min-w-0 leading-tight">
                    <b className="block text-[0.8rem] text-white">{t.quarters[p.q]}</b>
                    <small className="block text-[0.72rem] text-white/60 first-letter:uppercase">{p.fecha}</small>
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}

        <Link href={`${href(lang, "planetarium")}?astro=luna#cielo`} onClick={onClose}
          className="btn btn-primary mt-6 w-full justify-center"><Star size={17} aria-hidden /> {t.cta}</Link>
      </div>
    </dialog>,
    document.body,
  );
}
