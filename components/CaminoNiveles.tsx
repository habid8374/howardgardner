"use client";

// "Un mismo camino": una línea dorada se dibuja al bajar y une los cuatro niveles; cada
// punto se enciende cuando la línea llega a él (GSAP + ScrollTrigger). Con «reducir
// movimiento» la línea aparece completa y los puntos encendidos.
import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import type { Dict } from "@/lib/dictionaries";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export default function CaminoNiveles({ items }: { items: Dict["levels"]["items"] }) {
  const root = useRef<HTMLOListElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const el = root.current!;
        el.dataset.anim = "si";
        gsap.fromTo(
          ".cn-linea",
          { scaleY: 0 },
          { scaleY: 1, ease: "none", scrollTrigger: { trigger: el, start: "top 70%", end: "bottom 70%", scrub: 0.5 } }
        );
        gsap.utils.toArray<HTMLElement>(".cn-item", el).forEach((li) => {
          // se enciende al llegar y se queda encendido; solo se apaga si se vuelve a subir por encima
          ScrollTrigger.create({
            trigger: li, start: "top 70%",
            onEnter: () => li.classList.add("cn-on"),
            onLeaveBack: () => li.classList.remove("cn-on"),
          });
        });
        return () => { delete el.dataset.anim; el.querySelectorAll(".cn-on").forEach((n) => n.classList.remove("cn-on")); };
      });
      return () => mm.revert();
    },
    { scope: root }
  );

  return (
    <ol ref={root} className="group/cn relative mt-14 border-t border-ink/15 pl-9 md:pl-14">
      {/* riel y línea dorada */}
      <span aria-hidden className="absolute bottom-0 left-[11px] top-0 w-[2px] bg-ink/10 md:left-[19px]" />
      <span aria-hidden className="cn-linea absolute bottom-0 left-[11px] top-0 w-[2px] origin-top bg-gold md:left-[19px]" />
      {items.map((item, i) => (
        <li
          key={item.id}
          id={item.id}
          className="cn-item group/li relative grid grid-cols-[2.4rem_1fr] gap-x-6 gap-y-2 border-b border-ink/15 py-8 md:grid-cols-[80px_1.1fr_1.6fr_auto] md:items-baseline md:gap-x-10"
        >
          {/* punto del camino */}
          <span
            aria-hidden
            className="absolute -left-9 top-[2.6rem] h-[24px] w-[24px] rounded-full border-2 border-gold bg-gold shadow-[0_0_0_6px_rgba(227,178,60,0.18)] transition-all duration-500 md:-left-14 md:top-[2.9rem] md:h-[40px] md:w-[40px]
                       group-data-[anim=si]/cn:border-ink/20 group-data-[anim=si]/cn:bg-paper-2 group-data-[anim=si]/cn:shadow-none
                       group-data-[anim=si]/cn:group-[.cn-on]/li:border-gold group-data-[anim=si]/cn:group-[.cn-on]/li:bg-gold group-data-[anim=si]/cn:group-[.cn-on]/li:shadow-[0_0_0_6px_rgba(227,178,60,0.18)]"
          />
          <span className="h-display text-2xl text-navy/75 transition-colors duration-500 md:text-3xl group-data-[anim=si]/cn:group-[.cn-on]/li:text-navy">0{i + 1}</span>
          <div>
            <h3 className="h-display text-[clamp(1.6rem,2.6vw,2.2rem)] text-ink">{item.name}</h3>
            <p className="mt-1 text-sm font-semibold text-navy">{item.grades}</p>
          </div>
          <p className="col-start-2 text-[1.02rem] leading-relaxed text-muted md:col-start-auto">{item.desc}</p>
          <div className="col-start-2 flex flex-wrap gap-2 md:col-start-auto md:flex-col md:items-start">
            <span className="inline-flex w-fit rounded-full border border-ink/20 px-3 py-1 text-sm font-semibold text-ink">{item.ages}</span>
            {item.duration && (
              <span className="inline-flex w-fit rounded-full bg-ink/5 px-3 py-1 text-sm font-medium text-muted">{item.duration}</span>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
