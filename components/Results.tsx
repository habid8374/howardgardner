/* Resultados — vitrina de logros: sello A+, puesto municipal destacado y medallero por área.
   Fuentes: piezas oficiales del colegio (noviembre 2026), Índice de
   Clasificación del ICFES 2026 y Ranking Milton Ochoa. */
import { BookOpen, CalendarHeart, Calculator, FlaskConical, Landmark, MapPin, BarChart3, Trophy } from "@/components/iconos";
import type { Dict } from "@/lib/dictionaries";
import CifraSube from "./CifraSube";

// Íconos por posición: los datos vienen en el mismo orden en ambos idiomas
const FACT_ICONS = [Trophy, MapPin, BarChart3, CalendarHeart];
const AREA_ICONS = [Calculator, Landmark, BookOpen, FlaskConical];

function desde(n: string, d: string) {
  return n.endsWith("°") ? Number(d.match(/\d{3}/)?.[0] ?? 0) : 0;
}

export default function Results({ t }: { t: Dict }) {
  const r = t.results;
  const [top, ...rest] = r.facts;
  const ring = `${r.bigAria} · ${r.bigLabel.join(" ")} · `.toUpperCase();

  return (
    <section id="resultados" className="section relative z-[1] overflow-hidden bg-paper">
      {/* Brillo dorado detrás del sello */}
      <div aria-hidden className="pointer-events-none absolute -left-40 top-1/3 h-[560px] w-[560px] rounded-full bg-[radial-gradient(closest-side,rgba(227,178,60,0.22),transparent)]" />

      <div className="wrap relative">
        <div className="grid grid-cols-1 items-center gap-14 lg:grid-cols-[0.95fr_1.05fr] lg:gap-20">
          {/* Mensaje y sello */}
          <div>
            <p className="eyebrow text-navy">{r.eyebrow}</p>
            <h2 className="h-section mt-5 text-ink">{r.title}</h2>
            <p className="lead mt-6 max-w-md text-muted">{r.lead}</p>

            <div className="mt-12 flex justify-center lg:justify-start" role="img" aria-label={r.bigAria}>
              <div className="relative aspect-square w-[min(320px,72vw)] flex-none" aria-hidden>
                {/* Anillo con texto que gira despacio */}
                <svg viewBox="0 0 300 300" className="sello-giro absolute inset-0 h-full w-full">
                  <defs>
                    <path id="sello-circulo" d="M150,150 m-128,0 a128,128 0 1,1 256,0 a128,128 0 1,1 -256,0" />
                  </defs>
                  <circle cx="150" cy="150" r="146" fill="none" stroke="#e3b23c" strokeWidth="1.5" strokeDasharray="2 6" />
                  <text fill="#8a6410" fontSize="14" fontWeight="700" fontFamily="var(--font-manrope), sans-serif">
                    <textPath href="#sello-circulo" textLength="800" lengthAdjust="spacing">{ring + ring}</textPath>
                  </text>
                </svg>
                {/* Medalla */}
                <div className="absolute inset-[16%] flex flex-col items-center justify-center rounded-full bg-[linear-gradient(150deg,var(--navy-2),var(--ink))] shadow-[0_30px_60px_-24px_rgba(12,22,49,0.75),inset_0_0_0_6px_rgba(227,178,60,0.9),inset_0_0_0_10px_rgba(12,22,49,1),inset_0_0_0_11.5px_rgba(227,178,60,0.55)]">
                  <span className="h-display text-gold" style={{ fontSize: "clamp(4rem, 13vw, 6.2rem)", lineHeight: 0.85 }}>A+</span>
                  <span className="mt-2 font-[family-name:var(--font-mono-hud)] text-[0.62rem] uppercase tracking-[0.2em] text-gold-soft/85">ICFES 2026</span>
                </div>
              </div>

            </div>
          </div>

          {/* Cifras y medallero */}
          <div className="flex flex-col gap-5">
            {/* Puesto #1, destacado */}
            <div className="doodle-bg relative overflow-hidden rounded-[28px] bg-[linear-gradient(150deg,var(--navy-2),var(--ink))] p-7 text-white shadow-[0_30px_60px_-30px_rgba(12,22,49,0.7)] sm:p-9">
              <div className="relative flex items-center gap-6">
                <p className="h-display flex-none text-gold" style={{ fontSize: "clamp(4rem, 9vw, 6rem)", lineHeight: 0.9 }}>
                  <CifraSube valor={top.n} desde={desde(top.n, top.d)} />
                </p>
                <div className="min-w-0">
                  <h3 className="flex items-center gap-2 text-lg font-bold"><Trophy size={18} className="text-gold" aria-hidden /> {top.t}</h3>
                  <p className="mt-1.5 text-[0.95rem] leading-relaxed text-white/75">{top.d}</p>
                </div>
              </div>
            </div>

            {/* Las otras tres cifras */}
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {rest.map((f, i) => {
                const Icon = FACT_ICONS[i + 1];
                return (
                  <li key={f.t} className="relative rounded-[22px] bg-white p-5 shadow-[0_18px_40px_-28px_rgba(12,22,49,0.45)] ring-1 ring-line">
                    <span className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl bg-[#f8ecd0] text-[#8a6410]"><Icon size={17} aria-hidden /></span>
                    <p className="h-display text-[2.4rem] leading-none text-navy"><CifraSube valor={f.n} desde={desde(f.n, f.d)} /></p>
                    <h3 className="mt-3 text-[0.95rem] font-bold leading-snug text-ink">{f.t}</h3>
                    <p className="mt-1 text-[0.84rem] leading-relaxed text-muted">{f.d}</p>
                  </li>
                );
              })}
            </ul>

            {/* Medallero por área */}
            <div className="rounded-[28px] bg-white p-6 shadow-[0_18px_40px_-28px_rgba(12,22,49,0.45)] ring-1 ring-line sm:p-7">
              <h3 className="text-xs font-extrabold uppercase tracking-[0.16em] text-navy">{r.areasTitle}</h3>
              <p className="mt-1.5 text-[0.95rem] text-muted">{r.areasLead}</p>
              <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label={r.areasCaption}>
                {r.areas.map((a, i) => {
                  const Icon = AREA_ICONS[i];
                  return (
                    <li key={a.area} className={`flex flex-col items-center gap-2 rounded-2xl px-3 py-5 text-center ${a.first ? "bg-[#fbf4e2]" : "bg-paper"}`}>
                      <span
                        className={`flex h-14 w-14 items-center justify-center rounded-full shadow-[0_10px_20px_-10px_rgba(12,22,49,0.5)] ${
                          a.first
                            ? "bg-[linear-gradient(145deg,#f3dfa6,#e3b23c_55%,#b9861a)] text-ink"
                            : "bg-[linear-gradient(145deg,#f1f2f6,#c9ceda_55%,#9aa1b3)] text-ink"
                        }`}
                      >
                        <Icon size={22} aria-hidden />
                      </span>
                      <span className="mt-3 font-[family-name:var(--font-display)] text-[1.05rem] leading-tight text-ink">{a.area}</span>
                      <span className={`mt-auto translate-y-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${a.first ? "bg-gold text-ink" : "bg-[#e6e8ef] text-ink"}`}>{a.place}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
