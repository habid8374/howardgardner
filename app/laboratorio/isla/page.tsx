import HeroIsla from "@/components/HeroIsla";
import { getDictionary } from "@/lib/dictionaries";
import { href } from "@/lib/i18n";

/* Prototipo del hero "isla flotante" como página suelta (con barra propia y bloque de cierre). */
export default function IslaPage() {
  const t = getDictionary("es");
  return (
    <HeroIsla
      t={t.isla}
      enrollHref={href("es", "admissions", "preinscripcion")}
      homeHref={href("es", "home")}
      enrollLabel={t.hero.tabs[0]}
      siteLabel="Ver el sitio"
    />
  );
}
