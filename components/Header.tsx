"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Globe, Menu, MessageSquareText, Search, X } from "@/components/iconos";
import { href, pageFromPath, type Lang } from "@/lib/i18n";
import type { Dict, NavGroup } from "@/lib/dictionaries";
import Buscador, { type MuralLite } from "./Buscador";
import MegaPanel from "./MegaMenu";
import MenuMovil from "./MenuMovil";

type Props = { lang: Lang; t: Pick<Dict, "nav" | "common" | "wa" | "search" | "mega" | "faq">; mural?: MuralLite[] };

function rememberLang(lang: Lang) {
  try {
    document.cookie = `lang=${lang}; path=/; max-age=31536000; samesite=lax`;
  } catch {}
}

/* ── Selector de idioma ── */
function LangSwitch({ lang, t, variant }: Props & { variant: "bar" | "menu" }) {
  const page = pageFromPath(usePathname());
  const langs: Lang[] = ["es", "en"];

  if (variant === "bar") {
    // Un solo botón con el otro idioma: ocupa poco y es el patrón más reconocible.
    const other: Lang = lang === "es" ? "en" : "es";
    return (
      <Link
        href={href(other, page)}
        hrefLang={other}
        lang={other}
        onClick={() => rememberLang(other)}
        aria-label={`${t.common.language}: ${t.common.langNames[other]}`}
        title={t.common.langNames[other]}
        className="inline-flex h-11 items-center gap-1.5 rounded-full border border-white/20 px-3.5 text-xs font-bold uppercase tracking-wider text-white/85 transition-colors hover:border-white/40 hover:text-white"
      >
        <Globe size={15} aria-hidden /> {other}
      </Link>
    );
  }

  return (
    <div role="group" aria-label={t.common.language} className="grid grid-cols-2 gap-2">
      {langs.map((l) => (
        <Link
          key={l}
          href={href(l, page)}
          hrefLang={l}
          lang={l}
          onClick={() => rememberLang(l)}
          aria-current={l === lang ? "true" : undefined}
          className={`flex min-h-12 items-center justify-center gap-2 rounded-full border text-[0.95rem] font-semibold transition-colors ${
            l === lang ? "border-gold bg-gold text-ink" : "border-white/20 text-white"
          }`}
        >
          <Globe size={16} aria-hidden /> {t.common.langNames[l]}
        </Link>
      ))}
    </div>
  );
}

/* ── Submenú de escritorio ── */
function DesktopGroup({
  group, lang, open, active, onOpen, onClose, onToggle, mega, event,
}: {
  group: NavGroup; lang: Lang; open: boolean; active: boolean;
  onOpen: () => void; onClose: () => void; onToggle: () => void;
  mega: Dict["mega"]; event?: MuralLite;
}) {
  const id = `submenu-${group.page}`;

  if (group.items.length === 0) {
    return (
      <li>
        <Link
          href={href(lang, group.page)}
          aria-current={active ? "page" : undefined}
          className={`link inline-flex min-h-11 items-center whitespace-nowrap px-2 text-[0.93rem] xl:max-[1535px]:px-1 xl:max-[1535px]:text-[0.86rem] xl:max-[1365px]:text-[0.82rem] font-medium transition-colors hover:text-white ${active ? "text-white" : "text-white/80"}`}
        >
          {group.label}
        </Link>
      </li>
    );
  }

  return (
    <li
      onPointerEnter={(e) => e.pointerType === "mouse" && onOpen()}
      onPointerLeave={(e) => e.pointerType === "mouse" && onClose()}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={onToggle}
        className={`relative inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full px-2 text-[0.93rem] xl:max-[1535px]:px-1 xl:max-[1535px]:text-[0.86rem] xl:max-[1365px]:text-[0.82rem] font-medium transition-colors hover:text-white ${
          open ? "bg-white/10 text-white" : active ? "text-white" : "text-white/80"
        }`}
      >
        {group.label}
        <ChevronDown
          size={15}
          aria-hidden
          className="transition-transform duration-200"
          style={{ transform: open ? "rotate(180deg)" : "none", color: "var(--gold)" }}
        />
      </button>

      {/* Megamenú «vitrina» a lo ancho, debajo del menú (pt hace de puente para que el cursor no lo cierre) */}
      <div
        id={id}
        className={`absolute inset-x-0 top-[60px] z-10 pt-4 transition-[opacity,transform,visibility] duration-200 ${
          open ? "visible translate-y-0 opacity-100" : "pointer-events-none invisible -translate-y-2 opacity-0"
        }`}
        style={{ transitionTimingFunction: "var(--ease-out)" }}
        inert={!open}
      >
        <div className="mx-auto w-[min(1320px,calc(100vw-48px))]">
          <MegaPanel group={group} lang={lang} t={mega} event={event} onNavigate={onClose} open={open} />
        </div>
      </div>
    </li>
  );
}

export default function Header({ lang, t, mural = [] }: Props) {
  const pathname = usePathname();
  const [searchOpen, setSearchOpen] = useState(false);
  // Próximo evento del mural para el destacado del megamenú (la fecha se compara en el navegador)
  const [today] = useState(() => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(new Date()));
  const nextEvent = mural.filter((p) => p.eventDate && p.eventDate >= today).sort((a, b) => a.eventDate.localeCompare(b.eventDate))[0];

  // Ctrl/⌘ + K o «/» abren «¿Qué necesitas?»
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement)?.tagName) || (e.target as HTMLElement)?.isContentEditable;
      if ((e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const currentPage = pageFromPath(pathname);
  const nav = t.nav as NavGroup[];
  // Computador: cinco opciones. «El colegio» reúne Nosotros, Reconocimientos y el Mural;
  // PQRSF queda dentro de Contacto. El menú del celular sigue con la lista completa.
  const navPc = useMemo(() => {
    const g = (p: string) => nav.find((x) => x.page === p);
    const about = g("about"), logros = g("achievements"), mural = g("mural");
    const colegio: NavGroup | undefined = about && {
      ...about, label: t.mega.school,
      items: [...about.items, ...(logros?.items ?? []), ...(mural ? [{ label: t.common.muralLong, page: mural.page, hash: "mural" }] : [])],
    };
    return [colegio, g("learning"), g("planetarium"), g("admissions"), g("contact")].filter(Boolean) as NavGroup[];
  }, [nav, t.mega.school, t.common.muralLong]);
  const enColegio = ["about", "achievements", "mural"];

  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navRef = useRef<HTMLUListElement>(null);

  const openGroup = useCallback((i: number) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpenIndex(i);
  }, []);
  const closeSoon = useCallback(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpenIndex(null), 140);
  }, []);
  const closeAll = useCallback(() => {
    setOpenIndex(null);
    setMobileOpen(false);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Cierra menús al cambiar de página (ajuste de estado durante el render, sin efecto)
  const [prevPath, setPrevPath] = useState(pathname);
  if (pathname !== prevPath) {
    setPrevPath(pathname);
    setOpenIndex(null);
    setMobileOpen(false);
  }

  // Escape y clic afuera cierran el submenú de escritorio
  useEffect(() => {
    if (openIndex === null) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenIndex(null);
    const onDown = (e: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setOpenIndex(null);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [openIndex]);

  // Menú móvil: bloquea el fondo, Escape cierra, se cierra al pasar a escritorio
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMobileOpen(false);
    const onResize = () => window.innerWidth >= 1280 && setMobileOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [mobileOpen]);

  const solid = scrolled || mobileOpen || currentPage !== "home";

  return (
    <header
      className="fixed inset-x-0 top-0 z-50 text-white"
      style={{
        background: solid ? "rgba(12,22,49,0.96)" : "transparent",
        backdropFilter: solid ? "saturate(140%) blur(12px)" : "none",
        boxShadow: solid ? "0 1px 0 rgba(255,255,255,0.06)" : "none",
        transition: "background-color 250ms ease, box-shadow 250ms ease",
      }}
    >
      <div className="wrap flex h-[76px] items-center gap-4 xl:max-w-[1560px] xl:px-8 xl:max-[1535px]:gap-3 xl:max-[1535px]:px-4 2xl:gap-6">
        <Link href={href(lang, "home")} className="flex min-h-11 flex-none items-center gap-3" aria-label={`${t.common.home}: Howard Gardner Bilingual School`}>
          <Image src="/howard_gardner_logo_sin_fondo.png" alt="" width={44} height={42} className="h-11 w-auto" />
          <span className="flex flex-col whitespace-nowrap leading-none">
            <span className="text-[0.95rem] font-extrabold tracking-[0.08em]">HOWARD GARDNER</span>
            <span className="mt-1.5 text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-gold">Bilingual School</span>
          </span>
        </Link>

        <nav aria-label={lang === "es" ? "Principal" : "Main"} className="hidden flex-1 justify-center xl:flex">
          <ul ref={navRef} className="flex items-center gap-0.5">
            {navPc.map((group, i) => (
              <DesktopGroup
                key={group.page}
                group={group}
                lang={lang}
                open={openIndex === i}
                active={currentPage === group.page || (group.page === "about" && enColegio.includes(currentPage ?? ""))}
                onOpen={() => openGroup(i)}
                onClose={closeSoon}
                onToggle={() => setOpenIndex(openIndex === i ? null : i)}
                mega={t.mega}
                event={nextEvent}
              />
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex flex-none items-center gap-2.5 xl:ml-0 xl:max-[1535px]:gap-2">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label={t.search.button}
            aria-haspopup="dialog"
            title={`${t.search.button} (Ctrl K)`}
            className="max-[359px]:hidden inline-flex h-11 items-center gap-2 rounded-full border border-white/25 px-3 text-sm font-semibold text-white/90 transition-colors hover:border-gold hover:text-white min-[1800px]:px-4"
          >
            <Search size={17} aria-hidden />
            <span className="hidden min-[1800px]:inline">{t.search.button}</span>
          </button>
          <Link
            href={href(lang, "pqrsf")}
            aria-current={currentPage === "pqrsf" ? "page" : undefined}
            className={`hidden h-11 items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold uppercase tracking-wider transition-colors md:inline-flex xl:hidden ${
              currentPage === "pqrsf" ? "border-gold bg-gold text-ink" : "border-gold/60 text-gold hover:bg-gold hover:text-ink"
            }`}
          >
            <MessageSquareText size={15} aria-hidden /> <span className="xl:max-[1535px]:sr-only">{t.common.pqrsf}</span>
          </Link>
          <div className="hidden md:block">
            <LangSwitch lang={lang} t={t} variant="bar" />
          </div>
          <Link href={href(lang, "admissions", "preinscripcion")} className="btn btn-primary hidden !min-h-11 !px-5 !text-sm sm:inline-flex xl:max-[1535px]:!px-4">
            {t.common.enroll}
          </Link>
          <button
            type="button"
            className="-mr-2 inline-flex h-12 w-12 items-center justify-center rounded-full transition-colors hover:bg-white/10 xl:hidden"
            aria-label={mobileOpen ? t.common.menuClose : t.common.menuOpen}
            aria-expanded={mobileOpen}
            aria-controls="menu-movil"
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <X size={26} /> : <Menu size={26} />}
          </button>
        </div>
      </div>

      {/* Menú de celular y tableta: tarjetas */}
      <div id="menu-movil" hidden={!mobileOpen} className="xl:hidden" style={{ height: "calc(100dvh - 76px)", background: "var(--ink)" }}>
        {mobileOpen && (
          <div className="wrap flex h-full flex-col pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:max-w-[760px]">
            <MenuMovil lang={lang} t={t} nav={nav} onNavigate={closeAll}
              onSearch={() => { setMobileOpen(false); setSearchOpen(true); }}
              langSwitch={<LangSwitch lang={lang} t={t} variant="bar" />} />
          </div>
        )}
      </div>
      {/* Se monta al abrir: cada vez empieza vacío */}
      {searchOpen && <Buscador lang={lang} t={t} mural={mural} open onClose={() => setSearchOpen(false)} />}
    </header>
  );
}
