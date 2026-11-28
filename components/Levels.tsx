/* Niveles de formación según el sistema educativo colombiano (MEN).
   TODO(CLIENTE): confirmar grados ofrecidos y edades de ingreso. */
import type { Dict } from "@/lib/dictionaries";
import CaminoNiveles from "./CaminoNiveles";

export default function Levels({ t }: { t: Dict }) {
  const l = t.levels;
  return (
    <section id="niveles" className="section bg-paper-2">
      <div className="wrap">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-xl">
            <p className="eyebrow text-navy">{l.eyebrow}</p>
            <h2 className="h-section mt-5 text-ink">{l.title}</h2>
          </div>
          <p className="lead max-w-sm text-muted">{l.lead}</p>
        </div>

        <CaminoNiveles items={l.items} />
      </div>
    </section>
  );
}
