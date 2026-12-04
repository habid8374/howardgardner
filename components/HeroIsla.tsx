"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import s from "./HeroIsla.module.css";
import type { Dict } from "@/lib/dictionaries";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/* Hero "isla flotante": el colegio en miniatura sobre una isla de tierra, entre nubes.
   Capas: cielo → nubes lejanas → nombre → nubes del horizonte → isla → nubes del frente → HUD y textos.
   Solo datos reales del colegio (ICFES 2026, ranking, años, Oxford Quality) y la hora real de Sabanalarga. */

type Cloud = { top: string; left: string; w: string; dur: number; delay: number; amp?: string; op?: number; flip?: boolean };

const FAR: Cloud[] = [
  { top: "9%", left: "-4%", w: "26vw", dur: 70, delay: -20, op: 0.75 },
  { top: "4%", left: "38%", w: "18vw", dur: 80, delay: -45, op: 0.6, flip: true },
  { top: "14%", left: "72%", w: "30vw", dur: 64, delay: -8, op: 0.8 },
];
const HORIZON: Cloud[] = [
  { top: "58%", left: "-10%", w: "38vw", dur: 50, delay: -12, op: 0.95 },
  { top: "62%", left: "70%", w: "40vw", dur: 56, delay: -30, op: 0.95, flip: true },
  { top: "46%", left: "16%", w: "20vw", dur: 44, delay: -5, op: 0.85, flip: true },
  { top: "44%", left: "66%", w: "22vw", dur: 48, delay: -26, op: 0.85 },
];
const FRONT: Cloud[] = [
  { top: "78%", left: "-14%", w: "52vw", dur: 36, delay: -10, amp: "3vw" },
  { top: "80%", left: "62%", w: "56vw", dur: 40, delay: -22, amp: "3vw", flip: true },
  { top: "86%", left: "24%", w: "48vw", dur: 34, delay: -3, amp: "2vw" },
];
const WALL = [
  { left: "-6%", top: "0%", w: "62%" }, { left: "40%", top: "2%", w: "70%" },
  { left: "10%", top: "14%", w: "60%" }, { left: "58%", top: "16%", w: "54%" }, { left: "-10%", top: "22%", w: "52%" },
];

const FRINGE = [
  { left: "-10%", top: "6%" }, { left: "6%", top: "22%" }, { left: "20%", top: "2%" }, { left: "36%", top: "20%" },
  { left: "50%", top: "4%" }, { left: "64%", top: "24%" }, { left: "78%", top: "6%" }, { left: "90%", top: "22%" },
];

const DATA = [
  ["A+", "Categoría ICFES 2026"],
  ["#1", "Colegio de Sabanalarga"],
  ["71°", "De 540 colegios del Atlántico"],
  ["297", "Puntaje global · Saber 11° 2025"],
  ["16", "Años educando"],
  ["Oxford", "Quality · Oxford University Press"],
];

function Clouds({ list, cls }: { list: Cloud[]; cls: string }) {
  return list.map((c, i) => (
    <div
      key={i}
      data-cloud
      className={`${s.cloud} ${cls} ${c.flip ? s.flip : ""}`}
      style={{ top: c.top, left: c.left, width: c.w, opacity: c.op ?? 1, ["--dur" as string]: `${c.dur}s`, ["--delay" as string]: `${c.delay}s`, ["--amp" as string]: c.amp ?? "4vw" }}
    >
      {/* Decorativas: sin texto alternativo */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/isla/nube.webp" srcSet="/isla/nube-m.webp 600w, /isla/nube.webp 1200w" sizes={c.w} alt="" draggable={false} />
    </div>
  ));
}

/* Escudo del colegio entre "Howard" y "Gardner": flota suave con un halo dorado detrás. */
function Crest() {
  return (
    <span className={s.crestFloat}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/isla/escudo.webp" alt="" width={400} height={384} draggable={false} />
    </span>
  );
}

/* Hora real de Sabanalarga (Colombia, UTC−5). Se muestra solo en el navegador para no desfasar el HTML. */
function useBogotaTime() {
  const [now, setNow] = useState<string | null>(null);
  useEffect(() => {
    const f = new Intl.DateTimeFormat("es-CO", { timeZone: "America/Bogota", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
    const tick = () => setNow(f.format(new Date()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

function Word({ text }: { text: string }) {
  return (
    <span className={s.word} aria-hidden>
      {[...text].map((ch, i) => <span key={i} data-char className={s.char}>{ch}</span>)}
    </span>
  );
}

type Props = {
  t: Dict["isla"];
  enrollHref: string;
  homeHref: string;
  enrollLabel: string;
  siteLabel: string;
  /** Dentro del sitio: sin barra propia (usa el menú del sitio) ni bloque de cierre (sigue la sección de resultados). */
  embedded?: boolean;
};

export default function HeroIsla({ t, enrollHref, homeHref, enrollLabel, siteLabel, embedded = false }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const Wrapper = embedded ? "div" : "main";
  const time = useBogotaTime();

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const q = gsap.utils.selector(root);

        /* 1 · Entrada por capas */
        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
        tl.from(q("[data-sky]"), { opacity: 0, duration: 1.2, ease: "none" })
          .from(q("[data-far] [data-cloud]"), { opacity: 0, xPercent: (i) => (i % 2 ? 30 : -30), duration: 2, stagger: 0.1 }, 0.1)
          .from(q("[data-horizon] [data-cloud]"), { opacity: 0, yPercent: 30, duration: 1.8, stagger: 0.08 }, 0.3)
          .from(q("[data-char]"), { yPercent: 110, duration: 1.1, stagger: 0.035, ease: "expo.out" }, 0.5)
          .from(q("[data-crest]"), { scale: 0.4, opacity: 0, y: 30, duration: 1.4, ease: "back.out(1.7)" }, 0.8)
          .from(q("[data-island]"), { yPercent: 40, opacity: 0, scale: 0.9, filter: "blur(12px)", duration: 1.8, ease: "expo.out" }, 0.6)
          .from(q("[data-front] [data-cloud]"), { yPercent: 60, opacity: 0, duration: 1.6, stagger: 0.1 }, 0.9)
          .from(q("[data-ui]"), { opacity: 0, y: 16, duration: 0.9, stagger: 0.08 }, 1.4);

        /* 2 · Paralaje con el cursor (solo con mouse) */
        let off = () => {};
        if (window.matchMedia("(pointer: fine)").matches) {
          const layers = q<HTMLElement>("[data-depth]").map((el) => ({
            d: Number(el.dataset.depth),
            x: gsap.quickTo(el, "x", { duration: 1.2, ease: "power3" }),
            y: gsap.quickTo(el, "y", { duration: 1.2, ease: "power3" }),
          }));
          const move = (e: PointerEvent) => {
            const nx = e.clientX / window.innerWidth - 0.5;
            const ny = e.clientY / window.innerHeight - 0.5;
            layers.forEach((l) => { l.x(nx * l.d * -40); l.y(ny * l.d * -24); });
          };
          window.addEventListener("pointermove", move);
          off = () => window.removeEventListener("pointermove", move);
        }

        /* 3 · Salida con el scroll: la isla sube y crece, el nombre se va, y entramos a las nubes */
        const exit = gsap.timeline({
          scrollTrigger: { trigger: root.current, start: "top top", end: "bottom bottom", scrub: 0.8, invalidateOnRefresh: true },
          defaults: { ease: "none" },
        });
        exit.to(q("[data-exit-name]"), { yPercent: -60, opacity: 0, duration: 0.4 }, 0)
          .to(q("[data-ui-exit]"), { opacity: 0, duration: 0.2 }, 0)
          .to(q("[data-exit-island]"), { scale: 1.35, yPercent: -18, duration: 0.7 }, 0)
          .to(q("[data-exit-far]"), { yPercent: -25, duration: 0.7 }, 0)
          .to(q("[data-exit-front]"), { yPercent: -30, scale: 1.2, duration: 0.7 }, 0)
        // Página suelta: el muro de nubes (parte de translateY(115%) en el CSS) cubre la pantalla y hay una pausa antes del cierre.
        // En el sitio no hay muro: el borde de nubes de la sección siguiente sube con el scroll.
        if (!embedded) {
          exit.to(q("[data-wall]"), { y: 0, duration: 0.4 }, 0.25)
            .to(q("[data-wall-cloud]"), { yPercent: -20, duration: 0.4 }, 0.25)
            .to({}, { duration: 0.35 });
        }

        return () => off();
      });
      return () => mm.revert();
    },
    { scope: root, dependencies: [embedded] },
  );

  return (
    <Wrapper>
      <div ref={root} className={`${s.scene} ${embedded ? s.embedded : ""}`}>
        <section className={s.sticky} aria-labelledby="isla-titulo">
          <div data-sky className="absolute inset-0" aria-hidden />

          <div className={s.layer} data-depth="0.3" aria-hidden>
            <div data-far data-exit-far className="absolute inset-0"><Clouds list={FAR} cls={s.far} /></div>
          </div>

          <div className={s.layer} data-depth="0.5" style={{ zIndex: 2 }}>
            <h1 id="isla-titulo" className={s.name} data-name data-exit-name>
              <span className="sr-only">{t.srTitle}</span>
              <Word text="Howard" />
              <span className={s.crest} data-crest aria-hidden><Crest /></span>
              <Word text="Gardner" />
            </h1>
          </div>

          <div className={s.layer} data-depth="0.6" style={{ zIndex: 2 }} aria-hidden>
            <div data-horizon className="absolute inset-0"><Clouds list={HORIZON} cls="" /></div>
          </div>

          <div className={s.layer} data-depth="0.9" style={{ zIndex: 3 }}>
            <div className={s.islandWrap} data-exit-island>
              <div data-island>
                <div className={s.islandFloat}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/isla/isla.webp"
                    srcSet="/isla/isla-m.webp 1000w, /isla/isla.webp 1800w"
                    sizes="(max-width: 760px) 128vw, 66vw"
                    alt={t.alt}
                    fetchPriority="high"
                    draggable={false}
                  />
                  <div className={s.shade} aria-hidden />
                </div>
              </div>
            </div>
          </div>

          <div className={s.layer} data-depth="1.3" style={{ zIndex: 5 }} aria-hidden>
            <div data-front data-exit-front className="absolute inset-0"><Clouds list={FRONT} cls={s.front} /></div>
          </div>

          {/* Barra superior (solo en la página suelta; en el sitio se usa el menú principal) */}
          {!embedded && <header className={s.top} data-ui>
            <Link href={homeHref} className={s.brand}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/howard_gardner_logo_sin_fondo.png" alt="" />
              <span>Howard Gardner<br /><small style={{ fontWeight: 500, opacity: 0.8 }}>Bilingual School</small></span>
            </Link>
            <div className="flex items-center gap-3">
              <Link href={homeHref} className={s.ghost}>{siteLabel}</Link>
              <Link href={enrollHref} className={s.pill}>{enrollLabel}</Link>
            </div>
          </header>}

          {/* HUD con datos reales */}
          <div data-ui-exit className={s.ui}>
            <div className={`${s.hud} ${s.hudTL}`} data-ui>
              <div><b>{t.place}</b></div>
              <div className={s.dim}>{t.coords}</div>
              <div className={s.dim}>{t.grades}</div>
            </div>
            <div className={`${s.hud} ${s.hudTR}`} data-ui>
              <div><span className={s.live} aria-hidden />{t.localTime} <b suppressHydrationWarning>{time ?? "--:--:--"}</b></div>
              <div className={s.dim}>{t.icfes}</div>
              <div className={s.dim}>{t.open}</div>
            </div>

            <div className={s.badge} data-ui>
              <strong>A+</strong>
              {t.badge[0]}<br />{t.badge[1]}
            </div>

            <div className={s.copy} data-ui>
              {/* Solo en celular: cinta de logros que corre y cifras clave */}
              <div className={s.ticker} aria-hidden>
                <div className={s.tickerTrack}>
                  {[...t.ticker, ...t.ticker].map((x, i) => <span key={i}>{x}<i>✦</i></span>)}
                </div>
              </div>
              <ul className={s.stats}>
                {t.stats.map(([n, l]) => <li key={l}><b>{n}</b><span>{l}</span></li>)}
              </ul>
              <p>
                <strong>{t.leadStrong}</strong> <span className={s.rest}>{t.lead}</span>
              </p>
              <Link href={enrollHref} className={s.pill}>
                {t.cta}
                <span className={s.arrow} aria-hidden>→</span>
              </Link>
            </div>

            <div className={s.hint} data-ui aria-hidden>
              {t.scroll}
              <i />
            </div>
          </div>

          {/* Muro de nubes que cubre la pantalla al salir (página suelta) */}
          {!embedded && <div className={s.wall} data-wall aria-hidden>
            {WALL.map((c, i) => (
              <div key={i} data-wall-cloud className={s.cloud} style={{ left: c.left, top: c.top, width: c.w }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/isla/nube.webp" alt="" draggable={false} />
              </div>
            ))}
            <div className={s.fill} />
          </div>}

          <div className={s.grain} aria-hidden />
        </section>
      </div>

      {/* En el sitio: borde de nubes que sube sobre el hero y trae detrás la sección siguiente, sin pantalla vacía */}
      {embedded && (
        <div className={s.fringe} aria-hidden>
          {FRINGE.map((c, i) => (
            <div key={i} className={s.fringeCloud} style={{ left: c.left, top: c.top }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/isla/nube.webp" srcSet="/isla/nube-m.webp 600w, /isla/nube.webp 1200w" sizes="480px" alt="" draggable={false} />
            </div>
          ))}
          <div className={s.fringeFill} />
        </div>
      )}

      {/* Cierre: lo que hay detrás de las nubes (solo en la página suelta, en español) */}
      {!embedded && (
        <section className={s.closing} aria-labelledby="isla-cierre">
          <div className={s.inner}>
            <p className={s.kicker}>Howard Gardner Bilingual School · Sabanalarga, Atlántico</p>
            <h2 id="isla-cierre">Dieciséis años formando <em>en dos idiomas</em>, con resultados que se ven.</h2>
            <div className={s.dataLine}>
              {DATA.map(([n, label]) => (
                <div key={label}>
                  <strong>{n}</strong>
                  <span>{label}</span>
                </div>
              ))}
            </div>
            <div className={s.actions}>
              <Link href={enrollHref} className={s.pill}>
                {enrollLabel}
                <span className={s.arrow} aria-hidden>→</span>
              </Link>
              <Link href={homeHref} className={s.ghost}>Conocer el colegio</Link>
            </div>
          </div>
        </section>
      )}
    </Wrapper>
  );
}
