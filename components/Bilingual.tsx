import Image from "next/image";
import { Check } from "@/components/iconos";
import type { Dict } from "@/lib/dictionaries";
import { FrasesBilingues, TituloDosIdiomas } from "./FrasesBilingues";

/* TODO(CLIENTE): confirmar intensidad horaria de inglés, certificaciones
   de los docentes y exámenes internacionales que se preparan. */
// `claro`: versión sobre fondo claro, para alternar con los bloques azules vecinos
export default function Bilingual({ t, lang, claro = false }: { t: Dict; lang: "es" | "en"; claro?: boolean }) {
  const b = t.bilingual;
  return (
    <section id="bilinguismo" className={claro ? "section bg-paper text-ink" : "doodle-bg doodle-full section bg-navy text-white"}>
      <div className="wrap">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.25fr_0.75fr] lg:items-center lg:gap-16">
          <div>
            <p className={`eyebrow ${claro ? "text-navy" : "text-gold"}`}>{b.eyebrow}</p>
            <TituloDosIdiomas titulo={b.title} alterno={b.titleAlt} etiqueta={b.switchLang} acento={claro ? "text-navy" : "text-gold"} />
            <p className={`lead mt-6 max-w-xl ${claro ? "text-muted" : "text-white/75"}`}>{b.lead}</p>
            <ul className="mt-8 grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {b.points.map((p) => (
                <li key={p} className={`flex items-start gap-3 text-[0.95rem] leading-snug ${claro ? "text-ink/85" : "text-white/85"}`}>
                  <span className="mt-0.5 flex h-5 w-5 flex-none items-center justify-center rounded-full bg-gold text-ink">
                    <Check size={12} strokeWidth={3} aria-hidden />
                  </span>
                  {p}
                </li>
              ))}
            </ul>
          </div>
          {/* El anuncio oficial de Oxford Quality: la prueba, no un adorno */}
          <div className="photo-frame relative mx-auto aspect-[4/5] w-full max-w-[340px] overflow-hidden rounded-[24px] lg:rotate-[2.5deg]">
            <Image src="/oxford-quality.jpg" alt={b.imgAlt} fill sizes="(min-width: 1024px) 340px, 80vw" className="object-cover" />
          </div>
        </div>

        <div className={`mt-14 ${claro ? "rounded-[28px] bg-navy p-5 text-white sm:p-8" : "border-t border-white/12 pt-10"}`}>
          <FrasesBilingues frases={b.phrases} lang={lang} titulo={b.phrasesTitle} pista={b.phrasesHint} escucharEn={b.listenIn} />
        </div>
      </div>
    </section>
  );
}
