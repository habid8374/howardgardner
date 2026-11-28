"use client";

// Sección de Pedagogía: "Ocho maneras de ser inteligente" como historia que avanza
// con el scroll. La sección se queda fija y las ocho inteligencias pasan una a una
// (GSAP + ScrollTrigger), en computador y en celular. Con «reducir movimiento» se
// muestran como lista, sin fijar la sección.

import { useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { BookOpen, Sigma, Shapes, PersonStanding, Music, Users, HeartHandshake, Leaf, type LucideIcon } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import type { Dict } from "@/lib/dictionaries";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type Item = { icono: LucideIcon; color: string; d: { es: string; en: string } };

// Ilustraciones hechas con IA (ElevenLabs), una por inteligencia: /inteligencias/01.webp … 08.webp
const img = (i: number) => `/inteligencias/0${i + 1}.webp`;

// Descripciones generales de la teoría de Howard Gardner (no son datos del colegio).
const ITEMS: Item[] = [
  { icono: BookOpen, color: "#e0b43a", d: { es: "Pensar con palabras: leer, escribir, contar historias y explicar ideas.", en: "Thinking in words: reading, writing, telling stories and explaining ideas." } },
  { icono: Sigma, color: "#4f8fe8", d: { es: "Razonar con números y lógica: encontrar patrones, calcular y resolver problemas.", en: "Reasoning with numbers and logic: finding patterns, calculating and solving problems." } },
  { icono: Shapes, color: "#9b7be6", d: { es: "Pensar en imágenes: dibujar, imaginar espacios, leer mapas y construir.", en: "Thinking in pictures: drawing, imagining spaces, reading maps and building." } },
  { icono: PersonStanding, color: "#e8734f", d: { es: "Aprender con el cuerpo: el deporte, la danza, el teatro y el trabajo con las manos.", en: "Learning with the body: sports, dance, drama and hands-on work." } },
  { icono: Music, color: "#e05a8a", d: { es: "Sentir el ritmo: cantar, tocar, reconocer sonidos y crear melodías.", en: "Feeling the rhythm: singing, playing, recognizing sounds and making melodies." } },
  { icono: Users, color: "#3fb6a8", d: { es: "Entender a los demás: trabajar en equipo, escuchar y liderar.", en: "Understanding others: teamwork, listening and leading." } },
  { icono: HeartHandshake, color: "#d98f3e", d: { es: "Conocerse a sí mismo: reconocer emociones, fijarse metas y reflexionar.", en: "Knowing yourself: recognizing emotions, setting goals and reflecting." } },
  { icono: Leaf, color: "#5cae5a", d: { es: "Observar la naturaleza: clasificar plantas y animales y cuidar el entorno.", en: "Observing nature: classifying plants and animals and caring for the environment." } },
];

type Props = { lang: Lang; t: Pick<Dict, "pedagogy"> };

export default function InteligenciasScroll({ lang, t }: Props) {
  const { eyebrow, title, lead, intelligences: names } = t.pedagogy;
  const root = useRef<HTMLElement>(null);
  const [activa, setActiva] = useState(0);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      // Computador y celular: sección fija y tarjetas que se reemplazan con el scroll
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const el = root.current!;
        el.dataset.fijo = "si";
        const cards = gsap.utils.toArray<HTMLElement>(".ih-card", el);
        const glow = el.querySelector<HTMLElement>(".ih-glow");
        gsap.set(cards, { autoAlpha: 0, yPercent: 30, scale: 0.96 });
        gsap.set(cards[0], { autoAlpha: 1, yPercent: 0, scale: 1 });
        if (glow) gsap.set(glow, { backgroundColor: ITEMS[0].color });

        const n = cards.length - 1;
        const tl = gsap.timeline({
          defaults: { ease: "power2.inOut", duration: 1 },
          scrollTrigger: {
            trigger: el.querySelector(".ih-pin"),
            start: "top top",
            end: () => "+=" + window.innerHeight * 0.75 * n,
            pin: true,
            scrub: 0.6,
            snap: { snapTo: 1 / n, duration: { min: 0.2, max: 0.5 }, ease: "power1.inOut" },
            invalidateOnRefresh: true,
            onUpdate: (st) => setActiva(Math.round(st.progress * n)),
          },
        });
        for (let i = 1; i <= n; i++) {
          tl.to(cards[i - 1], { autoAlpha: 0, yPercent: -25, scale: 0.94 }, i - 1)
            .to(cards[i], { autoAlpha: 1, yPercent: 0, scale: 1 }, i - 1);
          if (glow) tl.to(glow, { backgroundColor: ITEMS[i].color }, i - 1);
        }
        ScrollTrigger.refresh();
        return () => {
          delete el.dataset.fijo;
        };
      });

      return () => mm.revert();
    },
    { scope: root }
  );

  return (
    <section ref={root} id="pedagogia" className="doodle-bg doodle-full group/ih relative border-t border-white/10 bg-navy text-paper">
      {/* celular con la sección fija: la introducción va antes, para que la tarjeta tenga toda la pantalla */}
      <div className="wrap hidden pb-2 pt-20 max-lg:group-data-[fijo=si]/ih:block">
        <p className="eyebrow text-gold">{eyebrow}</p>
        <h2 className="h-section mt-5 text-paper">{title}</h2>
        <p className="lead mt-6 text-paper/75">{lead}</p>
      </div>
      <div className="ih-pin relative overflow-hidden group-data-[fijo=si]/ih:flex group-data-[fijo=si]/ih:h-[100svh] group-data-[fijo=si]/ih:items-center group-data-[fijo=si]/ih:pt-[72px] max-md:group-data-[fijo=si]/ih:pb-[84px] lg:group-data-[fijo=si]/ih:pt-[76px] lg:group-data-[fijo=si]/ih:pb-0">
        {/* brillo de color de la inteligencia activa */}
        <div aria-hidden className="ih-glow pointer-events-none absolute right-[8%] top-1/2 hidden h-[320px] w-[320px] -translate-y-1/2 rounded-full opacity-25 blur-[90px] group-data-[fijo=si]/ih:block lg:h-[520px] lg:w-[520px] lg:blur-[120px]" />

        <div className="wrap relative grid grid-cols-1 gap-10 py-20 lg:grid-cols-[0.95fr_1.05fr] lg:items-start lg:gap-16 lg:py-28 group-data-[fijo=si]/ih:w-full group-data-[fijo=si]/ih:items-center group-data-[fijo=si]/ih:py-0">
          <div className="lg:sticky lg:top-28 group-data-[fijo=si]/ih:static max-lg:group-data-[fijo=si]/ih:hidden">
            <p className="eyebrow text-gold">{eyebrow}</p>
            <h2 className="h-section mt-5 text-paper">{title}</h2>
            <p className="lead mt-6 max-w-xl text-paper/75">{lead}</p>

            {/* contador y progreso (solo en computador, cuando la sección está fija) */}
            <div className="mt-10 hidden items-end gap-6 group-data-[fijo=si]/ih:flex">
              <p aria-live="polite" className="font-[family-name:var(--font-display)] text-6xl leading-none text-gold tabular-nums">
                0{activa + 1}
                <span className="text-2xl text-paper/40"> / 08</span>
              </p>
              <ol className="mb-2 flex gap-1.5" aria-hidden>
                {ITEMS.map((_, i) => (
                  <li key={i} className={`h-1.5 w-7 rounded-full transition-colors duration-300 ${i <= activa ? "bg-gold" : "bg-paper/20"}`} />
                ))}
              </ol>
            </div>
          </div>

          <div>
          {/* contador en celular, encima de la tarjeta */}
          <div className="mb-4 hidden items-center justify-between max-lg:group-data-[fijo=si]/ih:flex">
            <p className="font-[family-name:var(--font-display)] text-4xl leading-none text-gold tabular-nums">
              0{activa + 1}
              <span className="text-lg text-paper/40"> / 08</span>
            </p>
            <ol className="flex gap-1" aria-hidden>
              {ITEMS.map((_, i) => (
                <li key={i} className={`h-1.5 w-5 rounded-full transition-colors duration-300 ${i <= activa ? "bg-gold" : "bg-paper/20"}`} />
              ))}
            </ol>
          </div>

          {/* tarjetas: lista sin animación; apiladas en el mismo lugar cuando la sección está fija */}
          <ol className="relative grid gap-4 group-data-[fijo=si]/ih:block group-data-[fijo=si]/ih:h-[min(520px,calc(100svh-240px))] lg:group-data-[fijo=si]/ih:h-[min(560px,calc(100svh-150px))]">
            {ITEMS.map(({ icono: Icono, color, d }, i) => (
              <li
                key={i}
                className="ih-card overflow-hidden rounded-[28px] border border-paper/10 bg-paper/[0.06] p-6 backdrop-blur-sm group-data-[fijo=si]/ih:absolute group-data-[fijo=si]/ih:inset-0 group-data-[fijo=si]/ih:flex group-data-[fijo=si]/ih:flex-col sm:p-8"
              >
                <div className="relative -mx-6 -mt-6 mb-6 aspect-[16/9] overflow-hidden rounded-t-[27px] sm:-mx-8 sm:-mt-8 group-data-[fijo=si]/ih:mb-5 lg:group-data-[fijo=si]/ih:mb-6 group-data-[fijo=si]/ih:aspect-auto group-data-[fijo=si]/ih:min-h-0 group-data-[fijo=si]/ih:flex-1">
                  <Image src={img(i)} alt="" fill sizes="(min-width: 1024px) 560px, 100vw" className="object-cover" />
                </div>
                <div className="flex items-center gap-4">
                  <span className="flex h-12 w-12 flex-none items-center justify-center rounded-2xl" style={{ backgroundColor: color + "26", color }}>
                    <Icono className="h-6 w-6" aria-hidden />
                  </span>
                  <span className="text-sm font-bold tracking-[0.2em] text-paper/50">0{i + 1}</span>
                </div>
                <h3 className="mt-4 font-[family-name:var(--font-display)] text-3xl leading-tight text-paper lg:group-data-[fijo=si]/ih:text-4xl">{names[i]}</h3>
                <p className="mt-3 text-base leading-relaxed text-paper/75 lg:group-data-[fijo=si]/ih:text-lg">{d[lang]}</p>
              </li>
            ))}
          </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
