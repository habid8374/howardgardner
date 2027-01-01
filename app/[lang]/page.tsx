import Hero from "@/components/Hero";
import Results from "@/components/Results";
import Levels from "@/components/Levels";
import Bilingual from "@/components/Bilingual";
import InteligenciasScroll from "@/components/InteligenciasScroll";
import Gallery from "@/components/Gallery";
import MuralInicio from "@/components/mural/MuralInicio";
import { listPublished, samplePosts } from "@/lib/server/mural";
import AdmissionsBand from "@/components/AdmissionsBand";
import PlanetarioInicio from "@/components/planetario/PlanetarioInicio";
import Visit from "@/components/Visit";
import { isLang, type Lang } from "@/lib/i18n";
import { getDictionary } from "@/lib/dictionaries";
import { pageMetadata } from "@/lib/seo";
import { dbReady, publicCampuses } from "@/lib/server/db";
import { href } from "@/lib/i18n";
import { SITE_URL } from "@/lib/site";
import { todayBogota } from "@/lib/records";

export async function generateMetadata({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  return isLang(lang) ? pageMetadata(lang, "home") : {};
}

export default async function Home({ params }: PageProps<"/[lang]">) {
  const lang = (await params).lang as Lang;
  const t = getDictionary(lang);
  const campuses = await publicCampuses();
  // En una copia local sin base de datos se pueden ver ejemplos (MURAL_EJEMPLOS=1)
  const mural = !dbReady && process.env.MURAL_EJEMPLOS === "1" ? samplePosts() : await listPublished();
  return (
    <>
      <Hero lang={lang} t={t} />
      {/* Orden que alterna fondo claro y azul: Resultados (claro) · Pedagogía (azul) · Niveles (claro) · Bilingüismo (azul) · Noticias (claro)… */}
      <Results t={t} />
      <InteligenciasScroll lang={lang} t={{ pedagogy: t.pedagogy }} />
      <Levels t={t} />
      <Bilingual lang={lang} t={t} />
      <PlanetarioInicio lang={lang} t={t.planetarium.teaser} />
      <Gallery lang={lang} t={{ gallery: t.gallery, viewer: t.viewer }} limit={4} />
      {/* Adelanto del mural de familias, sobre el mismo fondo claro de Noticias */}
      <MuralInicio posts={mural} lang={lang} t={t.mural} muralHref={href(lang, "mural")} shareBase={`${SITE_URL}${href(lang, "mural")}`} todayServer={todayBogota()} />
      <AdmissionsBand lang={lang} t={t} />
      <Visit t={t} lang={lang} campuses={campuses} />
    </>
  );
}
