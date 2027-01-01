"use client";

// Podio del Saber 11°: al llegar con el scroll suben los pedestales y caen las medallas.
// Todo el contenido está en el HTML desde el inicio. La animación solo se arma si el podio
// aún no está a la vista, y con «reducir movimiento» se muestra quieto.
import { useEffect, useRef } from "react";

type Area = { area: string; place: string; first: boolean };
// Iniciales del área, como el grabado de una medalla ("Ciencias Sociales" → "CS")
const iniciales = (n: string) => n.split(/\s+/).filter((w) => !/^(de|del|y|and|of)$/i.test(w)).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

export default function Podio({ areas, primero, segundo, caption }: { areas: Area[]; primero: string; segundo: string; caption: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < innerHeight * 0.8) return;
    el.classList.add("podio-armado");
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      el.classList.add("podio-on");
    }, { threshold: 0.45 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const conIcono = areas.map((a) => ({ ...a, sigla: iniciales(a.area) }));
  const oro = conIcono.filter((a) => a.first);
  const plata = conIcono.filter((a) => !a.first);

  const medalla = (a: (typeof conIcono)[number], k: number, tono: "oro" | "plata") => (
    <li key={a.area} className="podio-medalla flex min-w-0 flex-1 flex-col items-center text-center" style={{ "--d": `${0.55 + k * 0.16}s` } as React.CSSProperties}>
      <span className={`podio-disco relative grid h-14 w-14 place-items-center overflow-hidden rounded-full text-ink shadow-[0_12px_22px_-10px_rgba(0,0,0,0.6)] sm:h-[72px] sm:w-[72px] ${
        tono === "oro" ? "bg-[linear-gradient(145deg,#f7e6b4,#e3b23c_55%,#b9861a)]" : "bg-[linear-gradient(145deg,#f4f5f8,#c9ceda_55%,#9aa1b3)]"}`}>
        <span aria-hidden className="absolute inset-[4px] rounded-full ring-1 ring-ink/25 sm:inset-[5px]" />
        <span className="h-display relative text-[1.3rem] leading-none tracking-tight text-ink/85 sm:text-[1.65rem]">{a.sigla}</span>
      </span>
      <span className="mt-2.5 max-w-full text-[0.7rem] font-semibold leading-tight text-white [overflow-wrap:anywhere] sm:text-[0.95rem]">{a.area}</span>
    </li>
  );

  return (
    <div ref={ref} className="podio mt-8" role="img" aria-label={`${caption}: ${areas.map((a) => `${a.area}, ${a.place}`).join("; ")}`}>
      <div className="flex items-end gap-3 sm:gap-5" aria-hidden>
        <div className="flex min-w-0 flex-[3] flex-col">
          <ul className="flex items-end gap-2 px-1 pb-4 sm:gap-4">{oro.map((a, k) => medalla(a, k, "oro"))}</ul>
          <div className="podio-pedestal relative grid h-32 place-items-center rounded-t-[18px] bg-[linear-gradient(180deg,#e3b23c,#b9861a)] sm:h-40" style={{ "--d": "0s" } as React.CSSProperties}>
            <span className="h-display text-[4.5rem] leading-none text-ink/85 sm:text-[6rem]">1</span>
            <span className="absolute bottom-3 text-xs font-bold uppercase tracking-[0.14em] text-ink/70">{primero}</span>
          </div>
        </div>
        <div className="flex min-w-0 flex-[1.15] flex-col">
          <ul className="flex items-end px-1 pb-4">{plata.map((a, k) => medalla(a, k + oro.length, "plata"))}</ul>
          <div className="podio-pedestal relative grid h-20 place-items-center rounded-t-[18px] bg-[linear-gradient(180deg,#c9ceda,#8e95a8)] sm:h-24" style={{ "--d": "0.15s" } as React.CSSProperties}>
            <span className="h-display text-[3rem] leading-none text-ink/80 sm:text-[3.6rem]">2</span>
            <span className="absolute bottom-2 text-[0.68rem] font-bold uppercase tracking-[0.12em] text-ink/65">{segundo}</span>
          </div>
        </div>
      </div>
      <div className="h-2 rounded-b-md bg-white/15" aria-hidden />
    </div>
  );
}
