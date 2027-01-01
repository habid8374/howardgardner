"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarCheck, Download, Mail, Phone, Search, Telescope } from "lucide-react";
import { clean, formatDate, PLANETARIO_LIMITS, PLANETARIO_STATUSES, planetarioApi, subscribeDemo, type CampusId, type PlanetarioRequest, type PlanetarioStatus } from "@/lib/records";
import type { AdminDict } from "@/lib/dictionaries/admin";
import { downloadXlsx } from "@/lib/xlsx-export";
import { Badge, Drawer, HistoryList, InfoGrid, Kpi, SampleTag, input } from "./ui";

type Lang = "es" | "en";

const TXT = {
  es: {
    title: "Solicitudes del planetario",
    lead: "Comunidades, juntas y entidades que piden «Planetario va a la plaza» desde la página del planetario.",
    statuses: { nueva: "Nueva", contactada: "Contactada", agendada: "Agendada", realizada: "Realizada", descartada: "Descartada" } as Record<PlanetarioStatus, string>,
    kpis: { fresh: "Nuevas sin atender", scheduled: "Agendadas", done: "Realizadas", total: "Total" },
    searchPlaceholder: "Buscar por nombre, comunidad, lugar, correo o número",
    allStatuses: "Todos los estados",
    cols: { id: "N.°", who: "Quién la pide", place: "Lugar", date: "Fecha deseada", people: "Personas", status: "Estado" },
    f: { name: "Nombre", org: "Comunidad o entidad", email: "Correo", phone: "Teléfono", place: "Lugar del evento", date: "Fecha deseada", people: "Personas que esperan", message: "Mensaje", received: "Recibida", formLang: "Idioma del formulario" },
    scheduled: "Fecha acordada", scheduledHelp: "Cuando acuerdes la fecha con la comunidad, guárdala aquí y cambia el estado a «Agendada».",
    saveDate: "Guardar fecha", write: "Escribir correo", call: "Llamar",
    empty: "Todavía no han llegado solicitudes del planetario.",
    noDate: "Sin fecha", historyDate: "Fecha acordada →",
    loadError: "No se pudieron cargar las solicitudes del planetario.",
    sheet: "Planetario", file: "solicitudes-planetario", report: "Solicitudes del planetario",
    csv: ["N.°", "Recibida", "Sede", "Nombre", "Comunidad o entidad", "Correo", "Teléfono", "Lugar", "Fecha deseada", "Personas", "Mensaje", "Estado", "Fecha acordada", "Notas internas"],
    summary: (n: number, fresh: number, sched: number) => `Total: ${n} · Nuevas: ${fresh} · Agendadas: ${sched}`,
  },
  en: {
    title: "Planetarium requests",
    lead: "Communities, neighborhood boards and organizations asking for “Planetarium in the plaza” from the planetarium page.",
    statuses: { nueva: "New", contactada: "Contacted", agendada: "Scheduled", realizada: "Done", descartada: "Declined" } as Record<PlanetarioStatus, string>,
    kpis: { fresh: "New, not handled", scheduled: "Scheduled", done: "Done", total: "Total" },
    searchPlaceholder: "Search by name, community, place, email or number",
    allStatuses: "All statuses",
    cols: { id: "No.", who: "Requested by", place: "Place", date: "Preferred date", people: "People", status: "Status" },
    f: { name: "Name", org: "Community or organization", email: "Email", phone: "Phone", place: "Event place", date: "Preferred date", people: "Expected people", message: "Message", received: "Received", formLang: "Form language" },
    scheduled: "Agreed date", scheduledHelp: "When you agree on the date with the community, save it here and set the status to “Scheduled”.",
    saveDate: "Save date", write: "Write an email", call: "Call",
    empty: "No planetarium requests yet.",
    noDate: "No date", historyDate: "Agreed date →",
    loadError: "Could not load the planetarium requests.",
    sheet: "Planetarium", file: "planetarium-requests", report: "Planetarium requests",
    csv: ["No.", "Received", "Campus", "Name", "Community or organization", "Email", "Phone", "Place", "Preferred date", "People", "Message", "Status", "Agreed date", "Internal notes"],
    summary: (n: number, fresh: number, sched: number) => `Total: ${n} · New: ${fresh} · Scheduled: ${sched}`,
  },
};

const fechaCorta = (v: string, lang: Lang) => (v ? new Date(`${v}T12:00:00`).toLocaleDateString(lang === "es" ? "es-CO" : "en-US", { day: "numeric", month: "short", year: "numeric" }) : "");

export default function PlanetarioPanel({ a: d, lang, campus, campusNames, campusLabel, userName, canExport }: {
  a: AdminDict; lang: Lang; campus: CampusId | ""; campusNames: Record<string, string>; campusLabel: string | null; userName: string; canExport: boolean;
}) {
  const x = TXT[lang];
  const [all, setAll] = useState<PlanetarioRequest[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<PlanetarioStatus | "">("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [fecha, setFecha] = useState<{ id: string; v: string } | null>(null);

  const load = useCallback(() => planetarioApi.list().then((r) => { setAll(r.requests); setError(null); }).catch(() => { setError(x.loadError); setAll((v) => v ?? []); }), [x.loadError]);
  useEffect(() => {
    let vivo = true;
    planetarioApi.list().then((r) => vivo && setAll(r.requests)).catch(() => { if (vivo) { setError(x.loadError); setAll([]); } });
    const off = subscribeDemo(load);
    const id = setInterval(load, 60_000);
    return () => { vivo = false; off(); clearInterval(id); };
  }, [load, x.loadError]);

  const rows = useMemo(() => (all ?? []).filter((r) => !campus || r.campus === campus), [all, campus]);
  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    return rows.filter((r) => (!status || r.status === status) && (!t || [r.id, r.name, r.org, r.place, r.email, r.phone].some((v) => v.toLowerCase().includes(t))));
  }, [rows, q, status]);
  const count = (s: PlanetarioStatus) => rows.filter((r) => r.status === s).length;
  const current = rows.find((r) => r.id === openId) ?? null;
  const fechaVal = current ? (fecha?.id === current.id ? fecha.v : current.scheduledFor) : "";

  const save = async (id: string, patch: Parameters<typeof planetarioApi.update>[1]) => {
    try {
      const r = await planetarioApi.update(id, patch);
      setAll((list) => (list ?? []).map((v) => (v.id === id ? r : v)));
    } catch { window.alert(d.saveError); }
  };

  function exportar() {
    const now = new Date();
    return downloadXlsx({
      filename: `${x.file}-${now.toISOString().slice(0, 10)}.xlsx`,
      sheet: x.sheet,
      title: campusLabel ? `${x.report} · ${campusLabel}` : x.report,
      meta: `${d.xlsx.meta(formatDate(now.toISOString(), lang, true), userName, filtered.length)}${filtered.length !== rows.length ? ` (${d.xlsx.filtered})` : ""}`,
      summary: x.summary(rows.length, count("nueva"), count("agendada")),
      columns: x.csv.map((header, i) => ({ header, width: [16, 18, 16, 24, 26, 28, 16, 30, 14, 10, 44, 14, 14, 40][i], wrap: [7, 10, 13].includes(i), date: i === 1 ? "datetime" : undefined, center: [8, 9, 11, 12].includes(i) })),
      rows: filtered.map((r) => [
        r.id, new Date(r.createdAt), campusNames[r.campus] ?? r.campus, r.name, r.org, r.email, r.phone, r.place, fechaCorta(r.date, lang),
        r.people ?? "", r.message, x.statuses[r.status], fechaCorta(r.scheduledFor, lang),
        r.notes.map((n) => `${formatDate(n.at, lang)}: ${n.text}${n.by ? ` (${n.by})` : ""}`).join("\n"),
      ]),
      tone: (ri, ci) => {
        const r = filtered[ri];
        if (ci === 0) return "strong";
        if (ci === 11) return r.status === "nueva" ? "warning" : r.status === "agendada" || r.status === "realizada" ? "ok" : undefined;
        return undefined;
      },
      footer: { ...d.xlsx },
    });
  }

  return (
    <section aria-labelledby="t-planetario">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 id="t-planetario" className="h-display text-[2.2rem] text-ink">{x.title}</h1>
          <p className="mt-1 max-w-2xl text-muted">{x.lead}</p>
        </div>
        {canExport && rows.length > 0 && <button type="button" onClick={exportar} className="btn btn-primary !min-h-11 !text-sm">
          <Download size={16} aria-hidden /> {d.download} ({filtered.length})
        </button>}
      </div>

      {error && <p role="alert" className="mt-6 rounded-2xl bg-red-50 p-4 text-sm font-semibold text-red-800">{error}</p>}

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label={x.kpis.fresh} value={count("nueva")} tone={count("nueva") ? "warn" : "default"} onClick={() => setStatus(status === "nueva" ? "" : "nueva")} active={status === "nueva"} />
        <Kpi label={x.kpis.scheduled} value={count("agendada")} onClick={() => setStatus(status === "agendada" ? "" : "agendada")} active={status === "agendada"} />
        <Kpi label={x.kpis.done} value={count("realizada")} tone="ok" onClick={() => setStatus(status === "realizada" ? "" : "realizada")} active={status === "realizada"} />
        <Kpi label={x.kpis.total} value={rows.length} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-3 rounded-2xl bg-white p-4 ring-1 ring-line md:grid-cols-[1.6fr_1fr]">
        <label className="relative">
          <span className="sr-only">{d.search}</span>
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={x.searchPlaceholder} className={`${input} pl-10`} />
        </label>
        <label>
          <span className="sr-only">{d.status}</span>
          <select value={status} onChange={(e) => setStatus(e.target.value as PlanetarioStatus | "")} className={input}>
            <option value="">{x.allStatuses}</option>
            {PLANETARIO_STATUSES.map((s) => <option key={s} value={s}>{x.statuses[s]}</option>)}
          </select>
        </label>
      </div>

      {all === null ? (
        <p className="mt-10 text-center text-muted">{d.loading}</p>
      ) : rows.length === 0 ? (
        <div className="mt-6 flex flex-col items-center gap-3 rounded-2xl bg-white px-6 py-14 text-center ring-1 ring-line">
          <Telescope size={32} className="text-navy" aria-hidden />
          <p className="text-muted">{x.empty}</p>
        </div>
      ) : (
        <>
          {/* Tabla en escritorio */}
          <div className="mt-4 hidden overflow-x-auto rounded-2xl bg-white ring-1 ring-line md:block">
            <table className="w-full min-w-[820px] text-left text-[0.92rem]">
              <thead className="bg-paper-2 text-xs uppercase tracking-[0.1em] text-muted">
                <tr>
                  {[x.cols.id, x.cols.who, x.cols.place, x.cols.date, x.cols.people, x.cols.status, ""].map((h, i) => (
                    <th key={i} scope="col" className="px-4 py-3 font-bold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id} className={`border-t border-line transition-colors hover:bg-paper ${r.status === "nueva" ? "shadow-[inset_4px_0_0_#e3b23c]" : ""}`}>
                    <td className="whitespace-nowrap px-4 py-3">
                      <p className="font-mono text-xs">{r.id}</p>
                      <p className="text-[11px] text-muted">{campusNames[r.campus]}</p>
                      <p className="text-xs text-muted">{formatDate(r.createdAt, lang)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{r.name}{r.sample && <SampleTag label={d.sample} />}</p>
                      {r.org && <p className="text-xs text-muted">{r.org}</p>}
                    </td>
                    <td className="px-4 py-3">{r.place}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {r.scheduledFor ? <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800"><CalendarCheck size={14} aria-hidden /> {fechaCorta(r.scheduledFor, lang)}</span> : fechaCorta(r.date, lang) || <span className="text-muted">{x.noDate}</span>}
                    </td>
                    <td className="px-4 py-3">{r.people ?? "—"}</td>
                    <td className="px-4 py-3"><Badge status={r.status} label={x.statuses[r.status]} /></td>
                    <td className="px-4 py-3 text-right">
                      <button type="button" onClick={() => setOpenId(r.id)} className="inline-flex min-h-10 items-center rounded-full px-4 font-semibold text-navy hover:bg-paper-2">{d.view}</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 && <p className="px-4 py-10 text-center text-muted">{d.noResults}</p>}
          </div>

          {/* Tarjetas en celular */}
          <ul className="mt-4 flex flex-col gap-3 md:hidden">
            {filtered.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => setOpenId(r.id)}
                  className={`w-full rounded-2xl bg-white p-4 text-left ring-1 ring-line active:bg-paper ${r.status === "nueva" ? "border-l-4 border-gold" : ""}`}>
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-semibold">{r.place}{r.sample && <SampleTag label={d.sample} />}</p>
                    <Badge status={r.status} label={x.statuses[r.status]} />
                  </div>
                  <p className="mt-1 text-sm text-muted">{r.name}{r.org ? ` · ${r.org}` : ""}</p>
                  <p className="mt-2 font-mono text-xs text-muted">{r.id} · {fechaCorta(r.scheduledFor || r.date, lang) || x.noDate}</p>
                </button>
              </li>
            ))}
            {filtered.length === 0 && <li className="py-10 text-center text-muted">{d.noResults}</li>}
          </ul>
        </>
      )}

      <Drawer open={!!current} onClose={() => { setOpenId(null); setFecha(null); setNote(""); }} title={current?.id ?? ""} closeLabel={d.close}>
        {current && (
          <div className="flex flex-col gap-8">
            <div className="flex flex-wrap items-center gap-2">
              <Badge status={current.status} label={x.statuses[current.status]} />
              {current.people && <span className="rounded-full bg-paper-2 px-2.5 py-1 text-xs font-bold">{current.people} {lang === "es" ? "personas" : "people"}</span>}
            </div>

            <InfoGrid items={[
              [d.campus, campusNames[current.campus] ?? current.campus],
              [x.f.received, formatDate(current.createdAt, lang, true)],
              [x.f.name, current.name],
              [x.f.org, current.org],
              [x.f.email, current.email],
              [x.f.phone, current.phone],
              [x.f.place, current.place],
              [x.f.date, fechaCorta(current.date, lang)],
              [x.f.people, current.people ? String(current.people) : ""],
              [x.f.formLang, d.langNames[current.lang]],
              [x.f.message, current.message, true],
            ]} />

            <div className="flex flex-wrap gap-2">
              <a href={`mailto:${current.email}?subject=${encodeURIComponent(`${x.title} · ${current.id}`)}`} className="btn btn-primary !min-h-11 !text-sm"><Mail size={16} aria-hidden /> {x.write}</a>
              {current.phone && <a href={`tel:${current.phone.replace(/[^0-9+]/g, "")}`} className="btn btn-ghost on-light !min-h-11 !text-sm text-ink"><Phone size={16} aria-hidden /> {x.call}</a>}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-sm font-semibold">{d.status}</span>
                <select value={current.status} onChange={(e) => save(current.id, { status: e.target.value as PlanetarioStatus })} className={`${input} mt-2`}>
                  {PLANETARIO_STATUSES.map((s) => <option key={s} value={s}>{x.statuses[s]}</option>)}
                </select>
              </label>
              <form className="block" onSubmit={(e) => { e.preventDefault(); save(current.id, { scheduledFor: fechaVal, ...(fechaVal && current.status !== "realizada" ? { status: "agendada" } : {}) }); setFecha(null); }}>
                <label>
                  <span className="text-sm font-semibold">{x.scheduled}</span>
                  <input type="date" value={fechaVal} onChange={(e) => setFecha({ id: current.id, v: e.target.value })} className={`${input} mt-2`} />
                </label>
                {fecha?.id === current.id && fecha.v !== current.scheduledFor && (
                  <button type="submit" className="btn btn-primary mt-2 !min-h-10 !text-sm">{x.saveDate}</button>
                )}
              </form>
            </div>
            <p className="-mt-5 text-xs text-muted">{x.scheduledHelp}</p>

            <div>
              <h3 className="text-sm font-semibold">{d.notes}</h3>
              <ul className="mt-3 flex flex-col gap-2">
                {current.notes.length === 0 && <li className="text-sm text-muted">{d.noNotes}</li>}
                {current.notes.map((n, i) => (
                  <li key={i} className="rounded-xl bg-white p-3 text-sm ring-1 ring-line">
                    <p>{n.text}</p>
                    <p className="mt-1 text-xs text-muted">{formatDate(n.at, lang, true)}{n.by ? ` · ${d.noteBy} ${n.by}` : ""}</p>
                  </li>
                ))}
              </ul>
              <form className="mt-3 flex gap-2" onSubmit={(e) => {
                e.preventDefault();
                if (!note.trim()) return;
                save(current.id, { note: clean(note, PLANETARIO_LIMITS.note) });
                setNote("");
              }}>
                <label className="flex-1">
                  <span className="sr-only">{d.newNote}</span>
                  <input value={note} maxLength={PLANETARIO_LIMITS.note} onChange={(e) => setNote(e.target.value)} placeholder={lang === "es" ? "Ej.: Llamé a la junta, confirman la plaza central" : "E.g. Called the board, they confirm the main plaza"} className={input} />
                </label>
                <button type="submit" className="btn btn-primary !min-h-11 !px-5 !text-sm">{d.add}</button>
              </form>
            </div>

            <HistoryList entries={current.history} title={d.history} empty={d.noHistory} lang={lang}
              describe={(e) => e.field === "scheduled" ? `${x.historyDate} ${fechaCorta(e.value, lang) || "—"}` : `${d.status} → ${x.statuses[e.value as PlanetarioStatus] ?? e.value}`} />
          </div>
        )}
      </Drawer>
    </section>
  );
}
