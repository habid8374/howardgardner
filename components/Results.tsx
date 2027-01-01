/* Resultados: el sello A+ como protagonista, una línea con los puestos y el podio del
   Saber 11° que se arma con el scroll. Fuentes: piezas oficiales del colegio (noviembre 2026),
   Índice de Clasificación del ICFES 2026 y Ranking Milton Ochoa. */
import Image from "next/image";
import type { Dict } from "@/lib/dictionaries";
import CifraSube from "./CifraSube";
import Podio from "./Podio";

function desde(n: string, d: string) {
  return /^\d+(°|st|nd|rd|th)$/.test(n) ? Number(d.match(/\d{3}/)?.[0] ?? 0) : 0;
}

export default function Results({ t }: { t: Dict }) {
  const r = t.results;
  const ring = `${r.bigAria} · ${r.bigLabel.join(" ")} · `.toUpperCase();

  return (
    <section id="resultados" className="doodle-bg doodle-claro section relative z-[1] overflow-hidden bg-paper">
      <div aria-hidden className="pointer-events-none absolute -right-40 top-10 h-[560px] w-[560px] rounded-full bg-[radial-gradient(closest-side,rgba(227,178,60,0.2),transparent)]" />

      <div className="wrap relative">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
          <div>
            <p className="eyebrow text-navy">{r.eyebrow}</p>
            <h2 className="h-section mt-5 text-ink">{r.title}</h2>
            <p className="lead mt-6 max-w-xl text-muted">{r.lead}</p>

            {/* Los puestos, en una sola línea que se lee de corrido */}
            <ul className="mt-8 flex max-w-xl flex-wrap gap-x-6 gap-y-3 border-t border-ink/10 pt-6">
              {r.rankLine.map(([n, d], i) => (
                <li key={n} className="flex items-baseline gap-2">
                  <span className={`h-display leading-none ${i === 0 ? "text-[2.2rem] text-[#8a6410]" : "text-[1.7rem] text-navy"}`}>
                    <CifraSube valor={n} desde={desde(n, d)} />
                  </span>
                  <span className="text-[0.92rem] leading-snug text-ink/75">{d}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Sello A+ */}
          <div className="order-first flex justify-center lg:order-none" role="img" aria-label={r.bigAria}>
            <div className="relative aspect-square w-[min(340px,74vw)] flex-none" aria-hidden>
              <svg viewBox="0 0 300 300" className="sello-giro absolute inset-0 h-full w-full">
                <defs>
                  <path id="sello-circulo" d="M150,150 m-128,0 a128,128 0 1,1 256,0 a128,128 0 1,1 -256,0" />
                </defs>
                <circle cx="150" cy="150" r="146" fill="none" stroke="#e3b23c" strokeWidth="1.5" strokeDasharray="2 6" />
                <text fill="#8a6410" fontSize="14" fontWeight="700" fontFamily="var(--font-manrope), sans-serif">
                  <textPath href="#sello-circulo" textLength="800" lengthAdjust="spacing">{ring + ring}</textPath>
                </text>
              </svg>
              <div className="absolute inset-[16%] flex flex-col items-center justify-center rounded-full bg-[linear-gradient(150deg,var(--navy-2),var(--ink))] shadow-[0_30px_60px_-24px_rgba(12,22,49,0.75),inset_0_0_0_6px_rgba(227,178,60,0.9),inset_0_0_0_10px_rgba(12,22,49,1),inset_0_0_0_11.5px_rgba(227,178,60,0.55)]">
                <span className="h-display text-gold" style={{ fontSize: "clamp(4.2rem, 14vw, 6.4rem)", lineHeight: 0.85 }}>A+</span>
                <span className="mt-2 font-[family-name:var(--font-mono-hud)] text-[0.62rem] uppercase tracking-[0.2em] text-gold-soft/85">ICFES 2026</span>
              </div>
            </div>
          </div>
        </div>

        {/* Podio del Saber 11° */}
        <div className="relative isolate mt-14 overflow-hidden rounded-[28px] bg-ink px-5 pb-0 pt-8 text-white shadow-[0_30px_60px_-30px_rgba(12,22,49,0.7)] sm:px-10 sm:pt-10">
          {/* El patio del colegio, oscurecido en azul para que el podio mande */}
          <Image src="/patio-podio.webp" alt="" fill sizes="(min-width: 1280px) 1200px, 100vw" className="-z-10 object-cover object-[50%_60%]" />
          <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(12,22,49,0.78)_0%,rgba(18,36,90,0.6)_45%,rgba(12,22,49,0.92)_100%)] lg:bg-[linear-gradient(90deg,rgba(12,22,49,0.92)_0%,rgba(18,36,90,0.62)_55%,rgba(12,22,49,0.8)_100%)]" />
          <div className="relative grid gap-3 lg:grid-cols-[1fr_1.4fr] lg:items-end lg:gap-12">
            <div className="lg:pb-10">
              <h3 className="font-display text-[1.7rem] leading-tight sm:text-[2.1rem]">{r.areasTitle}</h3>
              <p className="mt-2 max-w-sm text-[0.98rem] leading-relaxed text-white/75">{r.areasLead}</p>
            </div>
            <Podio areas={r.areas} primero={r.podiumFirst} segundo={r.podiumSecond} caption={r.podiumCaption} />
          </div>
        </div>
      </div>
    </section>
  );
}
