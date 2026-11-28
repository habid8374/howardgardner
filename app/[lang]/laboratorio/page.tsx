import type { Metadata } from "next";
import Pedagogy from "@/components/Pedagogy";
import InteligenciasScroll from "@/components/lab/InteligenciasScroll";
import { getDictionary } from "@/lib/dictionaries";
import type { Lang } from "@/lib/i18n";

// Página interna de prueba: fuera del menú, del sitemap y de los buscadores.
export const metadata: Metadata = {
  title: "Laboratorio · Howard Gardner",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export default async function Laboratorio({ params }: PageProps<"/[lang]/laboratorio">) {
  const lang = (await params).lang as Lang;
  const t = getDictionary(lang);
  const es = lang === "es";
  return (
    <>
      <section className="section bg-paper-2 pt-36">
        <div className="wrap max-w-3xl">
          <p className="eyebrow text-navy">{es ? "Página de prueba · no aparece en el menú ni en Google" : "Test page · not in the menu or on Google"}</p>
          <h1 className="h-section mt-5 text-ink">{es ? "Ocho maneras de ser inteligente, con scroll" : "Eight ways to be smart, with scroll"}</h1>
          <p className="lead mt-6 text-muted">
            {es
              ? "Arriba está la sección como se ve hoy. Debajo, la propuesta: en computador la sección se queda fija y las ocho inteligencias pasan una a una al bajar; en celular aparecen como tarjetas."
              : "Above is the section as it is today. Below is the proposal: on desktop the section stays in place and the eight intelligences go by one at a time as you scroll; on phones they appear as cards."}
          </p>
        </div>
      </section>

      <p className="wrap pt-10 text-sm font-bold uppercase tracking-[0.2em] text-muted">{es ? "Así está hoy" : "As it is today"}</p>
      <Pedagogy t={{ pedagogy: t.pedagogy, viewer: t.viewer }} />

      <p className="wrap py-10 text-sm font-bold uppercase tracking-[0.2em] text-muted">{es ? "Propuesta con scroll" : "Scroll proposal"}</p>
      <InteligenciasScroll
        lang={lang}
        eyebrow={t.pedagogy.eyebrow}
        title={t.pedagogy.title}
        lead={t.pedagogy.lead}
        names={t.pedagogy.intelligences}
      />

      <section className="section bg-paper">
        <div className="wrap max-w-2xl text-center text-muted">
          {es ? "Fin de la prueba. Si se aprueba, la propuesta reemplaza la sección de Pedagogía del inicio." : "End of test. If approved, the proposal replaces the Pedagogy section on the home page."}
        </div>
      </section>
    </>
  );
}
