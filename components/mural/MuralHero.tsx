import { CalendarDays, Images, Megaphone } from "@/components/iconos";
import type { Dict } from "@/lib/dictionaries";

/* Encabezado de la página del mural: «Mural / de familias» en grande y, al lado, el tablero de corcho
   en miniatura (mismo estilo de la isla del inicio) flotando suavemente. */
export default function MuralHero({ t, eyebrow, lead }: { t: Dict["mural"]; eyebrow: string; lead: string }) {
  return (
    <section className="doodle-bg doodle-full relative overflow-hidden bg-navy pb-14 pt-[132px] text-white lg:pb-20 lg:pt-[156px]">
      <style>{`
        @keyframes hg-tablero { 0%,100% { transform: translateY(-1.5%) rotate(-1deg); } 50% { transform: translateY(1.5%) rotate(1deg); } }
        @media (prefers-reduced-motion: no-preference) { .hg-tablero { animation: hg-tablero 7s ease-in-out infinite; } }
      `}</style>
      <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full opacity-[0.12]"
        style={{ background: "radial-gradient(closest-side, var(--gold), transparent)" }} />
      <div className="wrap relative grid items-center gap-6 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <p className="eyebrow text-gold" data-enter style={{ "--rise": "8px" } as React.CSSProperties}>{eyebrow}</p>
          <h1 className="mt-5 font-[family-name:var(--font-display)] leading-[0.86] tracking-[-0.04em]" data-enter style={{ "--d": "60ms", "--rise": "16px" } as React.CSSProperties}>
            <span className="block text-[clamp(4.2rem,11vw,9.5rem)]">{t.heroTitle}</span>
            <em className="block text-[clamp(3.2rem,8.4vw,7.2rem)] italic text-gold">{t.heroAccent}</em>
          </h1>
          <p className="lead mt-6 max-w-xl text-white/75" data-enter style={{ "--d": "140ms", "--rise": "10px" } as React.CSSProperties}>{lead}</p>
          <ul className="mt-6 flex flex-wrap gap-2" data-enter style={{ "--d": "200ms", "--rise": "8px" } as React.CSSProperties}>
            {[Images, Megaphone, CalendarDays].map((Icon, i) => (
              <li key={i} className="inline-flex items-center gap-2 rounded-full border border-white/25 px-3.5 py-1.5 text-sm font-semibold">
                <Icon size={15} className="text-gold" aria-hidden /> {t.heroChips[i]}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative mx-auto w-full max-w-[640px] lg:-mr-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/mural/tablero.webp" srcSet="/mural/tablero-m.webp 760w, /mural/tablero.webp 1400w" sizes="(min-width: 1024px) 640px, 92vw"
            width={1400} height={940} alt={t.heroAlt} fetchPriority="high"
            className="hg-tablero h-auto w-full drop-shadow-[0_40px_40px_rgba(0,0,0,0.35)]" />
        </div>
      </div>
    </section>
  );
}
