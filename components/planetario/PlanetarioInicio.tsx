import Link from "next/link";
import { ArrowRight, Telescope } from "lucide-react";
import { href, type Lang } from "@/lib/i18n";
import type { Dict } from "@/lib/dictionaries";

/* Anuncio del planetario en el inicio: la plaza de noche con la cúpula y un botón para entrar. */
export default function PlanetarioInicio({ lang, t }: { lang: Lang; t: Dict["planetarium"]["teaser"] }) {
  return (
    <section className="bg-paper px-[clamp(8px,0.9vw,16px)] py-[clamp(8px,0.9vw,16px)]">
      <Link href={href(lang, "planetarium")} className="group relative block overflow-hidden rounded-[clamp(20px,2vw,32px)] bg-ink text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/planetario/plaza.webp" alt="" loading="lazy"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-[1.04]" style={{ objectPosition: "62% 50%" }} />
        <span aria-hidden className="absolute inset-0 bg-[linear-gradient(90deg,rgba(12,22,49,0.92)_0%,rgba(12,22,49,0.55)_45%,rgba(12,22,49,0)_75%)] max-lg:bg-[linear-gradient(0deg,rgba(12,22,49,0.95)_10%,rgba(12,22,49,0.4)_60%,rgba(12,22,49,0.1)_100%)]" />
        <div className="relative flex min-h-[min(78svh,640px)] flex-col justify-end p-[clamp(24px,4vw,64px)] lg:max-w-[52%] lg:justify-center">
          <p className="eyebrow text-gold"><Telescope size={15} aria-hidden /> {t.eyebrow}</p>
          <h2 className="h-section mt-5">{t.title}</h2>
          <p className="lead mt-5 max-w-md text-white/80">{t.text}</p>
          <span className="btn btn-primary mt-8 self-start">{t.cta} <ArrowRight size={18} aria-hidden className="transition-transform group-hover:translate-x-1" /></span>
        </div>
      </Link>
    </section>
  );
}
