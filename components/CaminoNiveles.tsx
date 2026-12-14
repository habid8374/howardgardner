"use client";

// "Un mismo camino": cuatro tarjetas que suben como una escalera (crecer de nivel en nivel).
// Al llegar, las tarjetas aparecen una tras otra y una línea dorada las une por debajo
// (GSAP + ScrollTrigger). Con «reducir movimiento» todo aparece quieto.
import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Clock } from "lucide-react";
import type { Dict } from "@/lib/dictionaries";

gsap.registerPlugin(ScrollTrigger, useGSAP);

// Escalón de cada tarjeta en computador: la primera abajo, la última arriba
const STEP = ["lg:mt-24", "lg:mt-16", "lg:mt-8", "lg:mt-0"];

export default function CaminoNiveles({ items }: { items: Dict["levels"]["items"] }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const el = root.current!;
        const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 75%", once: true } });
        tl.from(".cn-card", { y: 60, opacity: 0, duration: 0.8, ease: "power3.out", stagger: 0.14 })
          .from(".cn-linea", { scaleX: 0, duration: 1.1, ease: "power2.inOut" }, 0.2)
          .from(".cn-punto", { scale: 0, duration: 0.4, ease: "back.out(2)", stagger: 0.2 }, 0.4);
      });
      return () => mm.revert();
    },
    { scope: root }
  );

  return (
    <div ref={root} className="relative mt-14">
      <ol className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4 lg:items-start lg:gap-5">
        {items.map((item, i) => (
          <li key={item.id} id={item.id} className={`cn-card scroll-mt-28 ${STEP[i]}`}>
            <article className="group flex h-full flex-col overflow-hidden rounded-[28px] bg-white shadow-[0_24px_50px_-32px_rgba(12,22,49,0.55)] ring-1 ring-line transition-transform duration-300 hover:-translate-y-1">
              <div className="relative aspect-[16/9] overflow-hidden lg:aspect-[16/11]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/niveles/${item.id}.webp`} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/0 to-ink/0" />
                <span className="absolute left-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-gold font-[family-name:var(--font-display)] text-lg font-medium text-ink shadow-[0_8px_18px_-8px_rgba(12,22,49,0.6)]">
                  0{i + 1}
                </span>
                <span className="absolute bottom-3 left-4 rounded-full bg-ink/55 px-3 py-1 text-sm font-bold text-white ring-1 ring-white/25 backdrop-blur-md">
                  {item.ages}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-6">
                <h3 className="h-display text-[clamp(1.5rem,2vw,1.8rem)] leading-tight text-ink">{item.name}</h3>
                <p className="mt-1.5 text-sm font-semibold leading-snug text-navy">{item.grades}</p>
                <p className="mt-3 text-[0.95rem] leading-relaxed text-muted">{item.desc}</p>
                {item.duration && (
                  <p className="mt-auto flex items-center gap-1.5 pt-5 text-sm font-semibold text-[#8a6410]">
                    <Clock size={15} aria-hidden /> {item.duration}
                  </p>
                )}
              </div>
            </article>
          </li>
        ))}
      </ol>

      {/* Camino dorado que une los cuatro niveles (computador) */}
      <div aria-hidden className="relative mt-10 hidden h-6 lg:block">
        <span className="absolute inset-x-[12.5%] top-1/2 h-[2px] -translate-y-1/2 bg-ink/10" />
        <span className="cn-linea absolute inset-x-[12.5%] top-1/2 h-[2px] -translate-y-1/2 origin-left bg-gold" />
        {items.map((item, i) => (
          <span key={item.id} className="cn-punto absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-paper-2 bg-gold shadow-[0_0_0_5px_rgba(227,178,60,0.22)]"
            style={{ left: `${12.5 + i * 25}%` }} />
        ))}
      </div>
    </div>
  );
}
