import { href, type Lang } from "@/lib/i18n";
import type { Dict } from "@/lib/dictionaries";
import HeroIsla from "./HeroIsla";

// Hero del inicio: el colegio en miniatura sobre una isla flotante entre las nubes (con el menú del sitio encima).
// El carrusel anterior con fotos del Family Day sigue en components/HeroCinematico.tsx por si se quiere volver a él.
export default function Hero({ lang, t }: { lang: Lang; t: Dict }) {
  return (
    <HeroIsla
      t={t.isla}
      enrollHref={href(lang, "admissions", "preinscripcion")}
      homeHref={href(lang, "home")}
      enrollLabel={t.common.enroll}
      siteLabel={t.common.home}
      embedded
    />
  );
}
