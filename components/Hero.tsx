import { waLink } from "@/lib/site";
import { href, type Lang } from "@/lib/i18n";
import type { Dict } from "@/lib/dictionaries";
import HeroCinematico, { type SlideCine } from "./HeroCinematico";

// Hero a pantalla completa: fotos de lado a lado con acercamiento lento y el texto abajo a la izquierda.
// Las fotos son del Family Day 2026 (con autorización de imagen de los padres); se cambiarán por
// fotos de cada tema (clases, inglés, fachada) cuando el fotógrafo del colegio las envíe.
export default function Hero({ lang, t }: { lang: Lang; t: Dict }) {
  const h = t.hero;
  const [enroll, family, aPlus, oxford] = h.slides;
  const enrollHref = href(lang, "admissions", "preinscripcion");
  const alt = h.photoAltFamilyDay;

  const slides: SlideCine[] = [
    {
      id: enroll.id, tab: h.tabs[0], badge: enroll.eyebrow, title: enroll.title, lead: enroll.lead,
      image: "/family-day-2026-3.jpg", alt, position: "50% 45%", positionMobile: "62% 50%",
      primary: { label: enroll.cta, href: enrollHref },
      secondary: { label: t.common.whatsapp, href: waLink(t.wa.admissions), external: true },
    },
    {
      id: aPlus.id, tab: h.tabs[1], badge: aPlus.eyebrow, title: aPlus.title, lead: aPlus.lead,
      image: "/family-day-2026-5.jpg", alt, position: "50% 40%", positionMobile: "55% 50%",
      primary: { label: aPlus.cta, href: href(lang, "achievements", "resultados") },
      secondary: { label: t.common.enroll, href: enrollHref },
    },
    {
      id: oxford.id, tab: h.tabs[2], badge: oxford.eyebrow, title: oxford.title, lead: oxford.lead,
      image: "/family-day-2026-4.jpg", alt, position: "50% 40%", positionMobile: "45% 50%",
      primary: { label: oxford.cta, href: href(lang, "learning", "bilinguismo") },
      secondary: { label: t.common.enroll, href: enrollHref },
    },
    {
      id: family.id, tab: h.tabs[3], badge: family.eyebrow, title: family.title, lead: family.lead,
      image: "/family-day-2026-2.jpg", alt: family.alt, position: "50% 40%", positionMobile: "50% 50%",
      primary: { label: family.cta, href: href(lang, "achievements", "noticias") },
      secondary: { label: t.common.enroll, href: enrollHref },
    },
    {
      id: "colegio", tab: h.tabs[4], badge: h.eyebrow, title: h.title, lead: h.lead,
      image: "/family-day-2026-6.jpg", alt, position: "50% 45%", positionMobile: "40% 50%",
      primary: { label: t.common.visit, href: waLink(t.wa.visit), external: true },
      secondary: { label: t.common.enroll, href: enrollHref },
    },
  ];

  return <HeroCinematico h1={h.h1} slides={slides} stats={h.stats} labels={h.carousel} />;
}
