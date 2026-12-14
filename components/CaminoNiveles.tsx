"use client";

// "Un mismo camino": cuatro tarjetas que suben como una escalera (crecer de nivel en nivel).
// En computador, el camino dorado avanza con el scroll: una chispa recorre la línea y,
// al pasar por cada punto, se enciende ese nivel (punto, edad y tarjeta).
// En celular, cada tarjeta se enciende al llegar a ella. Con «reducir movimiento» todo queda encendido.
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
      const el = root.current!;
      const cards = gsap.utils.toArray<HTMLElement>(".cn-card", el);
      const marks = gsap.utils.toArray<HTMLElement>(".cn-marca", el);
      const encender = (n: number) => {
        cards.forEach((c, i) => c.classList.toggle("cn-on", i < n));
        marks.forEach((m, i) => m.classList.toggle("cn-on", i < n));
      };

      const mm = gsap.matchMedia();
      mm.add(
        { desk: "(min-width: 1024px)", reduce: "(prefers-reduced-motion: reduce)" },
        (ctx) => {
          const { desk, reduce } = ctx.conditions as { desk: boolean; reduce: boolean };
          if (reduce) {
            encender(cards.length);
            return;
          }

          gsap.from(cards, {
            y: 60, opacity: 0, duration: 0.8, ease: "power3.out", stagger: 0.12,
            scrollTrigger: { trigger: el, start: "top 80%", once: true },
          });

          if (desk) {
            const total = cards.length - 1;
            const tl = gsap.timeline({
              scrollTrigger: {
                trigger: el,
                start: "top 78%",
                end: "top 28%",
                scrub: 0.5,
                onUpdate: (self) => {
                  const p = self.progress;
                  encender(p <= 0.001 ? 0 : Math.min(cards.length, Math.floor(p * total + 0.02) + 1));
                },
                onLeave: () => encender(cards.length),
                onLeaveBack: () => encender(0),
              },
            });
            tl.fromTo(".cn-linea", { scaleX: 0 }, { scaleX: 1, ease: "none" }, 0)
              .fromTo(".cn-chispa", { left: "12.5%" }, { left: "87.5%", ease: "none" }, 0);
          } else {
            cards.forEach((c) =>
              ScrollTrigger.create({
                trigger: c,
                start: "top 72%",
                onEnter: () => c.classList.add("cn-on"),
                onLeaveBack: () => c.classList.remove("cn-on"),
              })
            );
          }
          return () => encender(0);
        }
      );
      return () => mm.revert();
    },
    { scope: root }
  );

  return (
    <div ref={root} className="relative mt-14">
      {/* Camino dorado que une los cuatro niveles (computador): avanza con el scroll */}
      <div aria-hidden className="cn-ruta relative mb-8 hidden h-14 lg:block">
        <span className="absolute inset-x-[12.5%] top-3 h-[3px] -translate-y-1/2 rounded-full bg-ink/10" />
        <span className="cn-linea absolute inset-x-[12.5%] top-3 h-[3px] -translate-y-1/2 origin-left rounded-full" />
        <span className="cn-chispa absolute top-3 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" style={{ left: "12.5%" }} />
        {items.map((item, i) => (
          <span key={item.id} className="cn-marca absolute top-0 flex -translate-x-1/2 flex-col items-center" style={{ left: `${12.5 + i * 25}%` }}>
            <span className="cn-punto block h-6 w-6 rounded-full border-[3px] border-paper-2" />
            <span className="cn-edad mt-2 whitespace-nowrap font-[family-name:var(--font-mono-hud)] text-[0.7rem] uppercase tracking-[0.14em]">
              {item.ages}
            </span>
          </span>
        ))}
      </div>
      <ol className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4 lg:items-start lg:gap-5">
        {items.map((item, i) => (
          <li key={item.id} id={item.id} className={`cn-card scroll-mt-28 ${STEP[i]}`}>
            <article className="cn-tarjeta group flex h-full flex-col overflow-hidden rounded-[28px] bg-white ring-1 ring-line">
              <div className="relative aspect-[16/9] overflow-hidden lg:aspect-[16/11]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/niveles/${item.id}.webp`} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/0 to-ink/0" />
                <span className="cn-num absolute left-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-gold font-[family-name:var(--font-display)] text-lg font-medium text-ink">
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

    </div>
  );
}
