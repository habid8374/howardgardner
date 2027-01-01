import { notFound } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import About from "@/components/About";
import Rector from "@/components/Rector";
import Levels from "@/components/Levels";
import Bilingual from "@/components/Bilingual";
import InteligenciasScroll from "@/components/InteligenciasScroll";
import Results from "@/components/Results";
import Gallery from "@/components/Gallery";
import Admissions from "@/components/Admissions";
import Faq from "@/components/Faq";
import Visit from "@/components/Visit";
import Privacy from "@/components/Privacy";
import Pqrsf from "@/components/Pqrsf";
import CookiePolicy from "@/components/CookiePolicy";
import MuralTablero from "@/components/mural/MuralTablero";
import MuralHero from "@/components/mural/MuralHero";
import ViajeEspacial from "@/components/planetario/ViajeEspacial";
import Explora3D from "@/components/planetario/Explora3D";
import CieloInteractivo from "@/components/planetario/CieloInteractivo";
import PlanetarioPlaza from "@/components/planetario/PlanetarioPlaza";
import { listPublished, samplePosts } from "@/lib/server/mural";
import { dbReady } from "@/lib/server/db";
import { SITE_URL } from "@/lib/site";
import { LOCALES, PAGES, SUBPAGES, href, isLang, pageFromSlug, type Lang } from "@/lib/i18n";
import { campusFormText, getDictionary } from "@/lib/dictionaries";
import { pageMetadata } from "@/lib/seo";
import { publicCampuses } from "@/lib/server/db";
import { campusName, todayBogota } from "@/lib/records";

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.flatMap((lang) => SUBPAGES.map((key) => ({ lang, page: PAGES[key][lang] })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/[page]">) {
  const { lang, page } = await params;
  if (!isLang(lang)) return {};
  const key = pageFromSlug(lang, page);
  return key ? pageMetadata(lang, key) : {};
}

export default async function SubPage({ params }: PageProps<"/[lang]/[page]">) {
  const { lang: rawLang, page } = await params;
  const lang = rawLang as Lang;
  const key = pageFromSlug(lang, page);
  if (!key) notFound();
  const t = getDictionary(lang);
  const viewer = t.viewer;
  // Sedes desde la base de datos (se editan en el panel; la página se regenera al guardar)
  const campuses = ["admissions", "contact", "pqrsf", "mural", "planetarium"].includes(key) ? await publicCampuses() : [];
  const options = campuses.map((c) => ({ id: c.id, name: campusName(c, lang), soon: c.status === "soon" }));

  switch (key) {
    case "about":
      return (
        <>
          <PageHeader {...t.pageHeaders.about} />
          <About t={t} />
          <Rector t={t} />
        </>
      );
    case "learning":
      return (
        <>
          <PageHeader {...t.pageHeaders.learning} />
          <Levels t={t} />
          <InteligenciasScroll lang={lang} t={{ pedagogy: t.pedagogy }} />
          <Bilingual lang={lang} t={t} claro />
        </>
      );
    case "achievements":
      return (
        <>
          <PageHeader {...t.pageHeaders.achievements} />
          <Results t={t} />
          <Gallery lang={lang} t={{ gallery: t.gallery, viewer }} />
        </>
      );
    case "admissions":
      return (
        <>
          <PageHeader {...t.pageHeaders.admissions} />
          <Admissions lang={lang} t={{ admissions: t.admissions, demo: t.demo, campuses: campusFormText(t) }} campuses={options} />
          <Faq t={t} />
        </>
      );
    case "contact":
      return (
        <>
          <PageHeader {...t.pageHeaders.contact} />
          <Visit t={t} lang={lang} campuses={campuses} />
        </>
      );
    case "pqrsf":
      return (
        <>
          <PageHeader {...t.pageHeaders.pqrsf} />
          <Pqrsf lang={lang} t={{ pqrsf: t.pqrsf, demo: t.demo, grades: t.admissions.form.grades, campuses: campusFormText(t) }} campuses={options} />
        </>
      );
    case "mural": {
      // Publicaciones del panel; en una copia local sin base de datos se pueden ver ejemplos (MURAL_EJEMPLOS=1)
      const posts = !dbReady && process.env.MURAL_EJEMPLOS === "1" ? samplePosts() : await listPublished();
      const names = Object.fromEntries(campuses.map((c) => [c.id, campusName(c, lang)]));
      return (
        <>
          <MuralHero t={t.mural} eyebrow={t.mural.eyebrow} lead={t.pageHeaders.mural.lead} />
          <MuralTablero posts={posts} lang={lang} t={t.mural} todayServer={todayBogota()} campuses={campuses.length > 1 ? names : {}} shareBase={`${SITE_URL}${href(lang, "mural")}`} />
        </>
      );
    }
    case "planetarium":
      return (
        <>
          <ViajeEspacial v={t.planetarium.viaje} />
          <CieloInteractivo lang={lang} c={t.planetarium.cielo} />
          <Explora3D lang={lang} t={t.planetarium.explora} />
          <PlanetarioPlaza lang={lang} campuses={options}
            t={{ plaza: t.planetarium.plaza, consent: t.pqrsf.consent, demo: t.demo, campuses: campusFormText(t) }} />
        </>
      );
    case "cookies":
      return <CookiePolicy lang={lang} t={t} />;
    case "privacy":
      return <Privacy lang={lang} t={t} />;
    default:
      notFound();
  }
}
