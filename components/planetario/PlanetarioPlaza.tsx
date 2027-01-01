"use client";

// «El planetario va a la plaza»: el evento de diciembre, los equipos y el formulario para que
// una comunidad pida el planetario. La solicitud se radica como petición (PQRSF), así llega
// al panel del colegio con su número de radicado, plazo y respuesta.
import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Orbit, Send, Telescope, Users } from "lucide-react";
import { href, type Lang } from "@/lib/i18n";
import type { CampusFormText, Dict } from "@/lib/dictionaries";
import { ApiError, type CampusOption, LIMITS, pqrsfStore } from "@/lib/records";

type P = Dict["planetarium"]["plaza"];
type Props = { lang: Lang; t: { plaza: P; consent: Dict["pqrsf"]["consent"]; demo: Dict["demo"]; campuses: CampusFormText }; campuses: CampusOption[] };
type Errors = Partial<Record<"name" | "email" | "place" | "consent" | "campus", string>>;

const ICON = { cupula: Orbit, telescopios: Telescope, guias: Users } as const;
const field =
  "mt-2 block w-full min-h-12 rounded-xl border border-ink/20 bg-white px-4 text-base text-ink outline-none transition-[border-color,box-shadow] duration-200 focus:border-navy focus:shadow-[0_0_0_3px_rgba(18,36,90,0.15)]";

function Err({ id, msg }: { id: string; msg?: string }) {
  return msg ? <p id={id} className="mt-1.5 text-sm font-medium text-red-700">{msg}</p> : null;
}

export default function PlanetarioPlaza({ lang, t, campuses }: Props) {
  const p = t.plaza;
  const f = p.form;
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [netError, setNetError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const open = campuses.filter((c) => !c.soon);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const d = new FormData(form);
    const v = (k: string) => String(d.get(k) || "").trim();
    const campus = open.length > 1 ? v("sede") : open[0]?.id ?? "";
    const next: Errors = {};
    if (v("nombre").length < 3) next.name = f.errors.name;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v("correo"))) next.email = f.errors.email;
    if (v("lugar").length < 3) next.place = f.errors.place;
    if (!open.some((c) => c.id === campus)) next.campus = t.campuses.error;
    if (d.get("acepta") !== "on") next.consent = f.errors.consent;
    setErrors(next);
    if (Object.keys(next).length) {
      form.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
      return;
    }
    // Se radica como una petición con los datos del evento en la descripción
    const L = f.labels;
    const desc = [
      v("organizacion") && `${L.org}: ${v("organizacion")}`,
      `${L.place}: ${v("lugar")}`,
      v("fecha") && `${L.date}: ${v("fecha")}`,
      v("personas") && `${L.people}: ${v("personas")}`,
      v("mensaje") && `${L.message}: ${v("mensaje")}`,
    ].filter(Boolean).join("\n");
    const out = new FormData();
    out.set("lang", lang);
    out.set("sede", campus);
    out.set("tipo", "peticion");
    out.set("nombre", v("nombre"));
    out.set("correo", v("correo"));
    out.set("telefono", v("telefono"));
    out.set("asunto", `${f.subject}: ${v("lugar")}`.slice(0, LIMITS.subject));
    out.set("descripcion", desc.padEnd(20, ".").slice(0, LIMITS.description));
    out.set("acepta", "on");
    out.set("website", v("website"));
    setBusy(true);
    setNetError(null);
    try {
      const r = await pqrsfStore.add(out);
      setSent(r.id);
      form.reset();
      requestAnimationFrame(() => document.getElementById("solicitud-ok")?.focus());
    } catch (err) {
      const status = err instanceof ApiError ? err.status : 0;
      setNetError(status === 429 ? t.demo.rateError : t.demo.sendError);
    } finally {
      setBusy(false);
    }
  }

  const aria = (k: keyof Errors) => ({ "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `pe-${k}` : undefined });

  return (
    <>
      <section id="plaza" className="section figuras-planetario bg-paper text-ink">
        <div className="wrap">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.25fr] lg:items-center">
            <div>
              <p className="eyebrow text-navy">{p.eyebrow}</p>
              <h2 className="h-section mt-5">{p.title}</h2>
              <p className="lead mt-5 text-muted">{p.lead}</p>
              <dl className="mt-8 grid gap-3 sm:grid-cols-3">
                {p.facts.map(([a, b]) => (
                  <div key={a} className="rounded-2xl bg-white p-4 ring-1 ring-line">
                    <dt className="font-[family-name:var(--font-display)] text-[1.15rem] leading-tight text-navy">{a}</dt>
                    <dd className="mt-1 text-[0.8rem] text-muted">{b}</dd>
                  </div>
                ))}
              </dl>
            </div>
            {/* TODO(CLIENTE): reemplazar por fotos reales del evento de diciembre de 2026 */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/planetario/telescopios.webp" alt="" loading="lazy" className="aspect-[16/10] w-full rounded-[28px] object-cover shadow-[0_30px_60px_-30px_rgba(12,22,49,0.6)]" />
          </div>

          <h3 className="mt-16 font-[family-name:var(--font-display)] text-[1.7rem] text-ink">{p.teamTitle}</h3>
          <ul className="mt-6 grid gap-4 md:grid-cols-3">
            {p.team.map((it) => {
              const Icon = ICON[it.id as keyof typeof ICON] ?? Orbit;
              return (
                <li key={it.id} className="rounded-[22px] bg-white p-6 ring-1 ring-line">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-navy text-gold"><Icon size={22} aria-hidden /></span>
                  <p className="mt-4 text-lg font-bold">{it.title}</p>
                  <p className="mt-1.5 text-[0.95rem] leading-relaxed text-muted">{it.text}</p>
                </li>
              );
            })}
          </ul>
          <p className="mt-8 flex flex-wrap items-center gap-3 text-[0.95rem] text-muted">
            {p.muralText}
            <Link href={href(lang, "mural")} className="font-bold text-navy underline underline-offset-4">{p.muralCta}</Link>
          </p>
        </div>
      </section>

      <section id="solicitar" className="section figuras-planetario overflow-hidden border-t border-line bg-paper-2 text-ink">
        <div className="wrap relative grid gap-10 lg:grid-cols-[1fr_1.3fr]">
          <div>
            <p className="eyebrow text-navy">{f.eyebrow}</p>
            <h2 className="h-section mt-5">{f.title}</h2>
            <p className="lead mt-5 text-muted">{f.lead}</p>
          </div>

          <div className="rounded-[28px] bg-white p-6 text-ink shadow-[0_30px_60px_-34px_rgba(12,22,49,0.45)] ring-1 ring-line sm:p-8">
            {sent ? (
              <div id="solicitud-ok" tabIndex={-1} role="status" className="outline-none">
                <CheckCircle2 size={36} className="text-[#14857a]" aria-hidden />
                <p className="mt-3 font-[family-name:var(--font-display)] text-2xl">{f.okTitle}</p>
                <p className="mt-2 text-muted">{f.okText} <strong className="font-[family-name:var(--font-mono-hud)] text-ink">{sent}</strong></p>
                <p className="mt-2 text-sm text-muted">{f.okNext}</p>
                <Link href={href(lang, "pqrsf", "consultar")} className="btn btn-primary mt-5">{f.okLink}</Link>
              </div>
            ) : (
              <form onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
                <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
                <div className="sm:col-span-2">
                  <label htmlFor="pl-nombre" className="text-sm font-semibold">{f.name}</label>
                  <input id="pl-nombre" name="nombre" autoComplete="name" maxLength={LIMITS.name} className={field} {...aria("name")} />
                  <Err id="pe-name" msg={errors.name} />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="pl-org" className="text-sm font-semibold">{f.org}</label>
                  <input id="pl-org" name="organizacion" maxLength={120} placeholder={f.orgHint} className={field} />
                </div>
                <div>
                  <label htmlFor="pl-correo" className="text-sm font-semibold">{f.email}</label>
                  <input id="pl-correo" name="correo" type="email" autoComplete="email" maxLength={LIMITS.email} className={field} {...aria("email")} />
                  <Err id="pe-email" msg={errors.email} />
                </div>
                <div>
                  <label htmlFor="pl-tel" className="text-sm font-semibold">{f.phone}</label>
                  <input id="pl-tel" name="telefono" type="tel" autoComplete="tel" maxLength={LIMITS.phone} className={field} />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="pl-lugar" className="text-sm font-semibold">{f.place}</label>
                  <input id="pl-lugar" name="lugar" maxLength={120} className={field} {...aria("place")} />
                  <Err id="pe-place" msg={errors.place} />
                </div>
                <div>
                  <label htmlFor="pl-fecha" className="text-sm font-semibold">{f.date}</label>
                  <input id="pl-fecha" name="fecha" type="date" className={field} />
                </div>
                <div>
                  <label htmlFor="pl-personas" className="text-sm font-semibold">{f.people}</label>
                  <input id="pl-personas" name="personas" type="number" min={1} max={100000} inputMode="numeric" className={field} />
                </div>
                {open.length > 1 && (
                  <div className="sm:col-span-2">
                    <label htmlFor="pl-sede" className="text-sm font-semibold">{t.campuses.label}</label>
                    <select id="pl-sede" name="sede" defaultValue="" className={field} {...aria("campus")}>
                      <option value="" disabled>{t.campuses.placeholder}</option>
                      {open.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    <Err id="pe-campus" msg={errors.campus} />
                  </div>
                )}
                <div className="sm:col-span-2">
                  <label htmlFor="pl-msg" className="text-sm font-semibold">{f.message}</label>
                  <textarea id="pl-msg" name="mensaje" rows={3} maxLength={1500} className={`${field} py-3`} />
                </div>
                <div className="sm:col-span-2">
                  <label className="flex items-start gap-3 text-sm leading-relaxed text-muted">
                    <input type="checkbox" name="acepta" className="mt-1 h-5 w-5 flex-none accent-[var(--navy)]" {...aria("consent")} />
                    <span>
                      {t.consent[0]}
                      <Link href={href(lang, "privacy")} className="font-semibold text-navy underline underline-offset-2">{t.consent[1]}</Link>
                      {t.consent[2]}
                    </span>
                  </label>
                  <Err id="pe-consent" msg={errors.consent} />
                </div>
                {netError && <p role="alert" className="text-sm font-medium text-red-700 sm:col-span-2">{netError}</p>}
                {errors.campus && open.length <= 1 && <p role="alert" className="text-sm font-medium text-red-700 sm:col-span-2">{errors.campus}</p>}
                <div className="sm:col-span-2">
                  <button type="submit" disabled={busy} className="btn btn-primary w-full sm:w-auto">
                    <Send size={18} aria-hidden /> {busy ? f.sending : f.send}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
