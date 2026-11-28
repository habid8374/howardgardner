import type { Metadata } from "next";
import HeroCinematico, { type SlideCine } from "@/components/lab/HeroCinematico";
import Results from "@/components/Results";
import { getDictionary } from "@/lib/dictionaries";
import { href, type Lang } from "@/lib/i18n";
import { waLink } from "@/lib/site";

// Página interna de prueba: fuera del menú, del sitemap y de los buscadores.
export const metadata: Metadata = {
  title: "Prueba de hero · Howard Gardner",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export default async function HeroPrueba({ params }: PageProps<"/[lang]/hero-prueba">) {
  const lang = (await params).lang as Lang;
  const t = getDictionary(lang);
  const h = t.hero;
  const es = lang === "es";
  const [enroll, family, aPlus, oxford] = h.slides;
  const enrollHref = href(lang, "admissions", "preinscripcion");
  const tabs = es
    ? ["Inscripciones 2027", "Único A+", "Oxford Quality", "Family Day", "Nuestro colegio"]
    : ["Admissions 2027", "Only A+", "Oxford Quality", "Family Day", "Our school"];

  // Fotos provisionales del Family Day: se cambian por fotos reales de cada tema cuando el colegio las envíe.
  const slides: SlideCine[] = [
    { id: enroll.id, tab: tabs[0], badge: enroll.eyebrow, title: enroll.title, lead: enroll.lead, image: "/family-day-2026-3.jpg", alt: "", position: "50% 45%", positionMobile: "62% 50%",
      primary: { label: enroll.cta, href: enrollHref }, secondary: { label: t.common.whatsapp, href: waLink(t.wa.admissions), external: true } },
    { id: aPlus.id, tab: tabs[1], badge: aPlus.eyebrow, title: aPlus.title, lead: aPlus.lead, image: "/family-day-2026-5.jpg", alt: "", position: "50% 40%", positionMobile: "55% 50%",
      primary: { label: aPlus.cta, href: href(lang, "achievements", "resultados") }, secondary: { label: t.common.enroll, href: enrollHref } },
    { id: oxford.id, tab: tabs[2], badge: oxford.eyebrow, title: oxford.title, lead: oxford.lead, image: "/family-day-2026-4.jpg", alt: "", position: "50% 40%", positionMobile: "45% 50%",
      primary: { label: oxford.cta, href: href(lang, "learning", "bilinguismo") }, secondary: { label: t.common.enroll, href: enrollHref } },
    { id: family.id, tab: tabs[3], badge: family.eyebrow, title: family.title, lead: family.lead, image: "/family-day-2026-2.jpg", alt: family.alt, position: "50% 40%", positionMobile: "50% 50%",
      primary: { label: family.cta, href: href(lang, "achievements", "noticias") }, secondary: { label: t.common.enroll, href: enrollHref } },
    { id: "colegio", tab: tabs[4], badge: h.eyebrow, title: h.title, lead: h.lead, image: "/family-day-2026-6.jpg", alt: "", position: "50% 45%", positionMobile: "40% 50%",
      primary: { label: t.common.visit, href: waLink(t.wa.visit), external: true }, secondary: { label: t.common.enroll, href: enrollHref } },
  ];

  return (
    <>
      <HeroCinematico h1={h.h1} slides={slides} stats={h.stats} labels={h.carousel} />
      <Results t={t} />
    </>
  );
}
