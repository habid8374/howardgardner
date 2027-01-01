import Image from "next/image";
import { Check } from "@/components/iconos";
import type { Dict } from "@/lib/dictionaries";

/* TODO(CLIENTE): confirmar intensidad horaria de inglés, certificaciones
   de los docentes y exámenes internacionales que se preparan. */
// `claro`: versión sobre fondo claro, para alternar con los bloques azules vecinos
export default function Bilingual({ t, claro = false }: { t: Dict; claro?: boolean }) {
  const b = t.bilingual;
  return (
    <section id="bilinguismo" className={claro ? "section bg-paper text-ink" : "doodle-bg doodle-full section bg-navy text-white"}>
      <div className="wrap grid grid-cols-1 items-center gap-12 lg:grid-cols-[1fr_1fr] lg:gap-20">
        <div className="order-2 lg:order-1">
          <div className="photo-frame relative mx-auto aspect-[4/5] w-full max-w-[460px] overflow-hidden rounded-[28px]">
            <Image src="/oxford-quality.jpg" alt={b.imgAlt} fill sizes="(min-width: 1024px) 460px, 90vw" className="object-cover" />
          </div>
        </div>

        <div className="order-1 lg:order-2">
          <p className={`eyebrow ${claro ? "text-navy" : "text-gold"}`}>{b.eyebrow}</p>
          <h2 className="h-section mt-5">
            {b.title[0]}<span className={claro ? "text-navy" : "text-gold"}>{b.title[1]}</span>
          </h2>
          <p className={`lead mt-6 max-w-lg ${claro ? "text-muted" : "text-white/75"}`}>{b.lead}</p>
          <ul className="mt-9 flex flex-col">
            {b.points.map((p) => (
              <li key={p} className={`flex items-start gap-4 border-t py-4 text-[1.02rem] ${claro ? "border-ink/12 text-ink/90" : "border-white/12 text-white/90"}`}>
                <span className="mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-full bg-gold text-ink">
                  <Check size={14} strokeWidth={3} aria-hidden />
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
