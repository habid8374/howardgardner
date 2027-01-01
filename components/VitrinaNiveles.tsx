"use client";

// La vitrina de los niveles: una sola escena (un salón con cuatro pedestales que suben como
// una escalera). La sección queda fija mientras se baja: la escena pasa de día a noche y un
// rayo dorado enciende cada nivel, uno tras otro, con su ficha bilingüe.
// En celular la escena va arriba y se desliza hasta el nivel encendido; la ficha va abajo.
// Con «reducir movimiento» se muestran los cuatro niveles ya encendidos, uno debajo de otro.
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Clock } from "@/components/iconos";
import type { Dict } from "@/lib/dictionaries";

gsap.registerPlugin(ScrollTrigger, useGSAP);

// Centro de cada pedestal, en fracción del ancho de la escena
const X = [0.218, 0.406, 0.596, 0.783];
// Parte del recorrido (0 a 1) en la que cada nivel queda encendido: 0.2-0.4, 0.4-0.6…
const START = 0.2;
const SEG = 0.2;
const IMG = "/niveles/vitrina";

type L = Dict["levels"];

function Ficha({ item, i, l }: { item: L["items"][number]; i: number; l: L }) {
  return (
    <>
      <p className="font-[family-name:var(--font-mono-hud)] text-[0.7rem] uppercase tracking-[0.18em] text-gold">
        {l.stepOf} 0{i + 1} · {item.ages}
      </p>
      <h3 className="mt-1.5 font-[family-name:var(--font-display)] text-[1.25rem] leading-[1.08] text-white lg:mt-2 lg:text-[1.9rem]">
        {item.name}
        <span className="block text-[0.95rem] italic text-gold-soft lg:text-[1.9rem]">{item.other}</span>
      </h3>
      <p className="mt-1.5 text-xs font-semibold text-white/85 lg:mt-2 lg:text-sm">{item.grades}</p>
      <p className="vn-desc mt-2 text-[0.92rem] leading-relaxed text-white/70">{item.desc}</p>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 lg:mt-3 lg:block">
        <p className="font-[family-name:var(--font-display)] text-[0.88rem] italic text-gold lg:text-[1rem]">{item.say}</p>
        {item.duration && (
          <p className="flex items-center gap-1.5 text-[0.7rem] font-semibold text-white/70 lg:mt-3 lg:text-xs">
            <Clock size={13} aria-hidden /> {item.duration}
          </p>
        )}
      </div>
    </>
  );
}

export default function VitrinaNiveles({ l }: { l: L }) {
  const root = useRef<HTMLElement>(null);
  const [act, setAct] = useState(-1);
  const [quieto, setQuieto] = useState(false);
  const actRef = useRef(-1);

  useEffect(() => {
    const q = window.matchMedia("(prefers-reduced-motion: reduce)");
    const f = () => setQuieto(q.matches);
    f();
    q.addEventListener("change", f);
    return () => q.removeEventListener("change", f);
  }, []);

  useGSAP(
    () => {
      if (quieto) return;
      const el = root.current!;
      const frame = el.querySelector<HTMLElement>(".vn-frame")!;
      const stage = el.querySelector<HTMLElement>(".vn-stage")!;
      const lits = gsap.utils.toArray<HTMLElement>(".vn-lit", el);
      const mm = gsap.matchMedia();
      mm.add({ desk: "(min-width: 1024px)", mob: "(max-width: 1023px)" }, (ctx) => {
        const { desk } = ctx.conditions as { desk: boolean };
        // En celular la escena es más ancha que la pantalla: se desliza para centrar el pedestal
        const pan = (c: number) => {
          const sw = stage.offsetWidth, fw = frame.offsetWidth;
          const lim = Math.max(0, (sw - fw) / 2);
          return gsap.utils.clamp(-lim, lim, sw * (0.5 - c));
        };
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: el,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.6,
            invalidateOnRefresh: true,
            onUpdate: (s) => {
              const p = s.progress;
              const n = p < START ? -1 : Math.min(3, Math.floor((p - START) / SEG));
              if (n !== actRef.current) {
                actRef.current = n;
                setAct(n);
              }
            },
          },
        });
        tl.set({}, {}, 1)
          .to(".vn-intro", { opacity: 0, y: -24, duration: 0.08 }, 0.06)
          .to(".vn-noche", { opacity: 1, duration: 0.12 }, 0.05);
        lits.forEach((img, k) => {
          const s = START + k * SEG;
          tl.to(img, { opacity: 1, duration: 0.05 }, s);
          if (k < lits.length - 1) tl.to(img, { opacity: 0, duration: 0.05 }, s + SEG - 0.02);
          if (!desk) tl.to(stage, { x: () => pan(X[k]), duration: 0.06, ease: "power1.inOut" }, s - 0.05);
        });
      });
      return () => mm.revert();
    },
    { scope: root, dependencies: [quieto] }
  );

  const ir = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  if (quieto) {
    return (
      <section id="niveles" className="section bg-ink text-white">
        <div className="wrap">
          <p className="eyebrow text-gold">{l.eyebrow}</p>
          <h2 className="h-section mt-5 max-w-2xl">{l.title}</h2>
          <p className="lead mt-5 max-w-xl text-white/75">{l.lead}</p>
          <ol className="mt-12 grid gap-6 md:grid-cols-2">
            {l.items.map((item, i) => (
              <li key={item.id} id={item.id} className="overflow-hidden rounded-[24px] bg-white/5 ring-1 ring-white/10">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`${IMG}-${i + 1}.webp`} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover" style={{ objectPosition: `${X[i] * 100}% 50%` }} />
                <div className="p-6"><Ficha item={item} i={i} l={l} /></div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    );
  }

  const [t1, ...rest] = l.title.split(/,\s*/);
  const t2 = rest.join(", ");

  return (
    <section id="niveles" ref={root} className="relative h-[500svh] bg-ink" aria-label={l.title}>
      {/* Puntos de llegada del menú (Preescolar, Primaria…): cada uno a la altura de su nivel encendido */}
      {l.items.map((item, i) => (
        <span key={item.id} id={item.id} aria-hidden className="pointer-events-none absolute left-0 h-px w-px"
          style={{ top: `calc(${(START + (i + 0.5) * SEG) * 400}svh + 84px)` }} />
      ))}

      <div className="sticky top-0 h-[100svh] px-[clamp(8px,0.9vw,16px)] pb-[78px] pt-[72px] md:pb-[clamp(8px,0.9vw,16px)] lg:pt-[76px]">
        <div className="vn-frame relative h-full overflow-hidden rounded-[clamp(16px,1.6vw,28px)] bg-ink ring-1 ring-white/10">
          {/* Escena: día, noche y una imagen por nivel encendido, superpuestas */}
          <div className="vn-stage">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${IMG}-dia.webp`} alt="" className="absolute inset-0 h-full w-full object-cover" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${IMG}-noche.webp`} alt="" loading="lazy" className="vn-noche absolute inset-0 h-full w-full object-cover opacity-0" />
            {l.items.map((item, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={item.id} src={`${IMG}-${i + 1}.webp`} alt="" loading="lazy" className="vn-lit absolute inset-0 h-full w-full object-cover opacity-0" />
            ))}
          </div>
          <span aria-hidden className="vn-sombra pointer-events-none absolute inset-0" />

          {/* Presentación, sobre la escena de día */}
          <div className="vn-intro absolute inset-x-0 bottom-0 flex flex-col gap-4 p-[clamp(20px,3.6vw,56px)] pb-24 lg:flex-row lg:items-end lg:justify-between lg:pb-28">
            <div>
              <p className="eyebrow text-gold">{l.eyebrow}</p>
              <h2 className="mt-3 font-[family-name:var(--font-display)] text-[clamp(2.1rem,4.6vw,4.4rem)] leading-[0.98] text-white">
                {t1}{t2 && ","}
                {t2 && <span className="block italic text-gold-soft">{t2}</span>}
              </h2>
            </div>
            <div className="max-w-sm">
              <p className="text-[0.95rem] leading-relaxed text-white/80">{l.lead}</p>
              <p className="mt-3 flex items-center gap-2 font-[family-name:var(--font-mono-hud)] text-[0.7rem] uppercase tracking-[0.18em] text-gold">
                <span className="vn-baja" aria-hidden>↓</span> {l.hint}
              </p>
            </div>
          </div>

          {/* Fichas: una por nivel, aparece la del nivel encendido */}
          {l.items.map((item, i) => (
            <article key={item.id} className="vn-card" data-on={act === i} data-side={i < 2 ? "r" : "l"}
              style={{ "--x": X[i] } as React.CSSProperties} aria-hidden={act !== i}>
              <Ficha item={item} i={i} l={l} />
            </article>
          ))}

          {/* Camino dorado: indica el nivel y permite saltar a cualquiera */}
          <nav aria-label={l.eyebrow} className="absolute inset-x-0 bottom-0 flex justify-center p-3 lg:p-5">
            <ol className="flex items-center gap-1 rounded-full bg-ink/60 p-1.5 ring-1 ring-white/15 backdrop-blur-md">
              {l.items.map((item, i) => (
                <li key={item.id} className="relative">
                  <button type="button" onClick={() => ir(item.id)} aria-label={`${l.goTo} ${item.name}`} aria-current={act === i ? "step" : undefined}
                    className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold transition-colors duration-300 lg:px-4 ${i === act ? "bg-gold text-ink" : i < act ? "bg-gold/20 text-gold-soft" : "text-white/75 hover:text-white"}`}>
                    <span className="font-[family-name:var(--font-mono-hud)]">0{i + 1}</span>
                    <span className="hidden lg:inline">{item.name.replace(/^Educación /, "")}</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      </div>
    </section>
  );
}
