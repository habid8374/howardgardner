"use client";

// Viaje por el sistema solar: la sección queda fija mientras se baja. Arranca en la plaza de
// Sabanalarga con la cúpula del planetario; al bajar, el cohete despega y se detiene en la Luna,
// Marte, Júpiter y Saturno, cada uno con su ficha bilingüe. Con «reducir movimiento» se muestran
// las paradas una debajo de otra.
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { GraduationCap } from "@/components/iconos";
import type { Dict } from "@/lib/dictionaries";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type V = Dict["planetarium"]["viaje"];

const IMG = "/planetario";
// Centro del astro en cada imagen (fracción del ancho): en celular se recorta para que quede a la vista
const X: Record<string, number> = { plaza: 0.62, luna: 0.54, marte: 0.76, jupiter: 0.42, saturno: 0.56 };
// Lado de la ficha en computador (donde la imagen deja espacio libre)
const SIDE: Record<string, "l" | "r"> = { luna: "l", marte: "l", jupiter: "r", saturno: "l" };
const START = 0.16;
const SEG = 0.21;

function Ficha({ s, i, v }: { s: V["stops"][number]; i: number; v: V }) {
  return (
    <>
      <p className="font-[family-name:var(--font-mono-hud)] text-[0.7rem] uppercase tracking-[0.18em] text-gold">
        {v.stop} 0{i + 1} · {s.fact}
      </p>
      <h3 className="mt-1.5 font-[family-name:var(--font-display)] text-[1.35rem] leading-[1.05] text-white lg:mt-2 lg:text-[2.1rem]">
        {s.name}
        <span className="ml-2 italic text-gold-soft lg:ml-0 lg:block">{s.other}</span>
      </h3>
      <p className="vj-desc mt-2 text-[0.92rem] leading-relaxed text-white/75">{s.desc}</p>
      <p className="mt-2 flex items-center gap-2 text-[0.78rem] font-semibold text-gold-soft lg:mt-3 lg:text-sm">
        <GraduationCap size={15} aria-hidden /> {s.learn}
      </p>
    </>
  );
}

export default function ViajeEspacial({ v }: { v: V }) {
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
      const scenes = gsap.utils.toArray<HTMLElement>(".vj-scene", el);
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.6,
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
        .to(".vj-intro", { opacity: 0, y: -24, duration: 0.07 }, 0.04)
        // Despegue: la plaza se aleja hacia abajo mientras se acerca la primera parada
        .to(scenes[0], { scale: 1.18, yPercent: 10, duration: START + 0.04 }, 0)
        .to(".vj-estela", { opacity: 1, duration: 0.05 }, START - 0.08)
        .to(".vj-estela", { opacity: 0, duration: 0.05 }, START + 0.02);
      scenes.slice(1).forEach((img, k) => {
        const s = START + k * SEG;
        tl.fromTo(img, { opacity: 0 }, { opacity: 1, duration: 0.06 }, s - 0.05)
          // Acercamiento lento al astro durante toda la parada
          .fromTo(img, { scale: 1.16 }, { scale: 1, duration: SEG + 0.05, ease: "power1.out" }, s - 0.05);
        if (k < scenes.length - 2) tl.to(img, { opacity: 0, duration: 0.05 }, s + SEG - 0.03);
      });
    },
    { scope: root, dependencies: [quieto] }
  );

  const ir = (id: string) => document.getElementById(`parada-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });

  if (quieto) {
    return (
      <section id="planetario" className="section bg-ink pt-[140px] text-white">
        <div className="wrap">
          <p className="eyebrow text-gold">{v.eyebrow}</p>
          <h1 className="h-section mt-5 max-w-3xl">{v.title} <span className="italic text-gold-soft">{v.titleB}</span></h1>
          <p className="lead mt-5 max-w-xl text-white/75">{v.lead}</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${IMG}/plaza.webp`} alt="" className="mt-10 aspect-[16/9] w-full rounded-[24px] object-cover" />
          <ol className="mt-10 grid gap-6 md:grid-cols-2">
            {v.stops.map((s, i) => (
              <li key={s.id} id={`parada-${s.id}`} className="overflow-hidden rounded-[24px] bg-white/5 ring-1 ring-white/10">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`${IMG}/${s.id}.webp`} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover" style={{ objectPosition: `${X[s.id] * 100}% 50%` }} />
                <div className="p-6"><Ficha s={s} i={i} v={v} /></div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    );
  }

  const ids = ["plaza", ...v.stops.map((s) => s.id)];

  return (
    <section id="planetario" ref={root} className="relative h-[560svh] bg-ink" aria-label={v.eyebrow}>
      {/* Puntos de llegada de cada parada */}
      {v.stops.map((s, i) => (
        <span key={s.id} id={`parada-${s.id}`} aria-hidden className="pointer-events-none absolute left-0 h-px w-px"
          style={{ top: `calc(${(START + (i + 0.45) * SEG) * 460}svh + 84px)` }} />
      ))}

      <div className="sticky top-0 h-[100svh] px-[clamp(8px,0.9vw,16px)] pb-[78px] pt-[72px] md:pb-[clamp(8px,0.9vw,16px)] lg:pt-[76px]">
        <div className="relative h-full overflow-hidden rounded-[clamp(16px,1.6vw,28px)] bg-ink ring-1 ring-white/10">
          {ids.map((id, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={id} src={`${IMG}/${id}.webp`} alt="" loading={i < 2 ? "eager" : "lazy"}
              className={`vj-scene absolute inset-0 h-full w-full object-cover will-change-transform ${i ? "opacity-0" : ""}`}
              style={{ objectPosition: `${X[id] * 100}% 50%` }} />
          ))}
          <span aria-hidden className="vj-estela pointer-events-none absolute inset-0 opacity-0" />
          <span aria-hidden className="vj-sombra pointer-events-none absolute inset-0" />

          {/* Presentación, sobre la plaza */}
          <div className="vj-intro absolute inset-x-0 bottom-0 flex flex-col gap-4 p-[clamp(20px,3.6vw,56px)] pb-20 lg:flex-row lg:items-end lg:justify-between lg:pb-28">
            <div className="max-w-3xl">
              <p className="eyebrow text-gold">{v.eyebrow}</p>
              <h1 className="mt-3 font-[family-name:var(--font-display)] text-[clamp(2.1rem,4.8vw,4.6rem)] leading-[0.98] text-white">
                {v.title}
                <span className="block italic text-gold-soft">{v.titleB}</span>
              </h1>
            </div>
            <div className="max-w-sm">
              <p className="text-[0.95rem] leading-relaxed text-white/85">{v.lead}</p>
              <p className="mt-3 flex items-center gap-2 font-[family-name:var(--font-mono-hud)] text-[0.7rem] uppercase tracking-[0.18em] text-gold">
                <span className="vn-baja" aria-hidden>↓</span> {v.hint}
              </p>
            </div>
          </div>

          {v.stops.map((s, i) => (
            <article key={s.id} className="vj-card" data-on={act === i} data-side={SIDE[s.id]} aria-hidden={act !== i}>
              <Ficha s={s} i={i} v={v} />
            </article>
          ))}

          <nav aria-label={v.eyebrow} className="absolute inset-x-0 bottom-0 flex justify-center p-3 lg:p-5">
            <ol className="flex items-center gap-1 rounded-full bg-ink/60 p-1.5 ring-1 ring-white/15 backdrop-blur-md">
              {v.stops.map((s, i) => (
                <li key={s.id}>
                  <button type="button" onClick={() => ir(s.id)} aria-label={`${v.goTo} ${s.name}`} aria-current={act === i ? "step" : undefined}
                    className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold transition-colors duration-300 lg:px-4 ${i === act ? "bg-gold text-ink" : i < act ? "bg-gold/20 text-gold-soft" : "text-white/75 hover:text-white"}`}>
                    <span className="font-[family-name:var(--font-mono-hud)]">0{i + 1}</span>
                    <span className="hidden sm:inline">{s.name.replace(/^(La|The) /, "")}</span>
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
