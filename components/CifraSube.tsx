"use client";

// Número que sube de 0 a su valor la primera vez que entra en pantalla ("#1", "71°", "16").
// El valor real está en el HTML desde el inicio (buscadores y lectores de pantalla); con
// «reducir movimiento» no se anima.
import { useEffect, useRef, useState } from "react";

// `desde`: valor inicial (p. ej. puestos: baja del total de colegios hasta el puesto logrado)
export default function CifraSube({ valor, desde = 0, duracion = 1400 }: { valor: string; desde?: number; duracion?: number }) {
  const m = valor.match(/^(\D*)(\d+)(\D*)$/);
  const ref = useRef<HTMLSpanElement>(null);
  const [n, setN] = useState<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!m || !el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const fin = Number(m[2]);
    if (fin < 2 && !desde) return; // "#1" no tiene a dónde subir
    let raf = 0;
    // si ya está a la vista al cargar, no se esconde el número
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    setN(desde);
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const paso = (t: number) => {
        const p = Math.min(1, (t - t0) / duracion);
        setN(Math.round(desde + (fin - desde) * (1 - Math.pow(1 - p, 3))));
        if (p < 1) raf = requestAnimationFrame(paso);
      };
      raf = requestAnimationFrame(paso);
    }, { rootMargin: "0px 0px -15% 0px" });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!m || n === null) return <span ref={ref}>{valor}</span>;
  return (
    <span ref={ref} className="tabular-nums">
      <span aria-hidden>{m[1]}{n}{m[3]}</span>
      <span className="sr-only">{valor}</span>
    </span>
  );
}
