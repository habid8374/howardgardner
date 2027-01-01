import "server-only";
import type { CampusId, HistoryEntry, Note, PlanetarioRequest, StaffUser } from "@/lib/records";
import { sql } from "./db";

type Row = {
  id: string; created_at: string | Date; lang: "es" | "en"; campus: CampusId; name: string; org: string; email: string; phone: string;
  place: string; event_date: string; people: number | null; message: string; status: PlanetarioRequest["status"]; scheduled_for: string;
  notes: Note[]; history: HistoryEntry[]; sample: boolean;
};

export const toRequest = (r: Row): PlanetarioRequest => ({
  id: r.id, createdAt: new Date(r.created_at).toISOString(), lang: r.lang, campus: r.campus, name: r.name, org: r.org, email: r.email,
  phone: r.phone, place: r.place, date: r.event_date, people: r.people, message: r.message, status: r.status, scheduledFor: r.scheduled_for,
  notes: r.notes ?? [], history: r.history ?? [], sample: r.sample,
});

/* La tabla se crea sola la primera vez (mismo SQL que schema.sql), así la bandeja funciona sin pasos manuales. */
let lista: Promise<void> | null = null;
export function ensurePlanetario() {
  lista ??= (async () => {
    await sql`CREATE SEQUENCE IF NOT EXISTS planetario_seq`;
    await sql`CREATE TABLE IF NOT EXISTS planetario_requests (
      id text PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now(), lang text NOT NULL CHECK (lang IN ('es','en')),
      campus text NOT NULL DEFAULT 'principal', name text NOT NULL, org text NOT NULL DEFAULT '', email text NOT NULL,
      phone text NOT NULL DEFAULT '', place text NOT NULL, event_date text NOT NULL DEFAULT '', people integer,
      message text NOT NULL DEFAULT '', status text NOT NULL DEFAULT 'nueva', scheduled_for text NOT NULL DEFAULT '',
      notes jsonb NOT NULL DEFAULT '[]', history jsonb NOT NULL DEFAULT '[]', sample boolean NOT NULL DEFAULT false)`;
    await sql`CREATE INDEX IF NOT EXISTS planetario_campus_idx ON planetario_requests (campus, created_at DESC)`;
    // En la demo, la bandeja arranca con ejemplos para que no se vea vacía
    if (process.env.DEMO_MODE === "1") {
      const [{ n }] = (await sql`SELECT count(*)::int AS n FROM planetario_requests`) as { n: number }[];
      if (!n) await seedPlanetario();
    }
  })().catch((e) => { lista = null; throw e; });
  return lista;
}

export async function listPlanetario(user: StaffUser) {
  await ensurePlanetario();
  const rows = (user.campus
    ? await sql`SELECT * FROM planetario_requests WHERE campus = ${user.campus} ORDER BY created_at DESC LIMIT 2000`
    : await sql`SELECT * FROM planetario_requests ORDER BY created_at DESC LIMIT 2000`) as Row[];
  return rows.map(toRequest);
}

export async function getPlanetarioRow(id: string) {
  await ensurePlanetario();
  const rows = (await sql`SELECT * FROM planetario_requests WHERE id = ${id}`) as Row[];
  return rows[0];
}

export async function insertPlanetario(d: { lang: "es" | "en"; campus: string; name: string; org: string; email: string; phone: string; place: string; date: string; people: number | null; message: string }) {
  await ensurePlanetario();
  const year = new Date().getFullYear();
  const rows = await sql`
    INSERT INTO planetario_requests (id, lang, campus, name, org, email, phone, place, event_date, people, message)
    VALUES ('PLAN-' || ${String(year)} || '-' || lpad(nextval('planetario_seq')::text, 4, '0'),
      ${d.lang}, ${d.campus}, ${d.name}, ${d.org}, ${d.email}, ${d.phone}, ${d.place}, ${d.date}, ${d.people}, ${d.message})
    RETURNING *`;
  return toRequest(rows[0] as Row);
}

/* Ejemplos ficticios (solo en la demo). Se borran y se vuelven a crear con «Restaurar ejemplos». */
export async function seedPlanetario() {
  const day = (d: number) => new Date(Date.now() - d * 86400e3).toISOString();
  const future = (d: number) => new Date(Date.now() + d * 86400e3).toISOString().slice(0, 10);
  const ej = [
    { id: "PLAN-2027-E001", at: day(1), name: "Junta de ejemplo del barrio Centro", org: "Junta de Acción Comunal (ejemplo)", email: "junta@ejemplo.com", phone: "300 000 0101", place: "Plaza principal de Sabanalarga", date: future(40), people: 300, message: "Queremos una noche de observación para las familias del barrio. (ejemplo)", status: "nueva", sched: "" },
    { id: "PLAN-2027-E002", at: day(6), name: "Docente de ejemplo", org: "Institución Educativa de ejemplo", email: "docente@ejemplo.com", phone: "300 000 0102", place: "Cancha del colegio, corregimiento de ejemplo", date: future(25), people: 120, message: "Para los estudiantes de primaria, en la jornada de la tarde. (ejemplo)", status: "agendada", sched: future(28) },
    { id: "PLAN-2027-E003", at: day(20), name: "Biblioteca de ejemplo", org: "Biblioteca municipal (ejemplo)", email: "biblioteca@ejemplo.com", phone: "", place: "Parque de ejemplo", date: "", people: 80, message: "Actividad de vacaciones para niños. (ejemplo)", status: "contactada", sched: "" },
  ];
  await sql`DELETE FROM planetario_requests WHERE sample = true`;
  for (const r of ej) {
    const history = r.status === "nueva" ? [] : [{ at: r.at, field: "status", value: r.status, by: "Coordinación (ejemplo)" }];
    await sql`INSERT INTO planetario_requests (id, created_at, lang, campus, name, org, email, phone, place, event_date, people, message, status, scheduled_for, history, sample)
      VALUES (${r.id}, ${r.at}, 'es', 'principal', ${r.name}, ${r.org}, ${r.email}, ${r.phone}, ${r.place}, ${r.date}, ${r.people}, ${r.message}, ${r.status}, ${r.sched}, ${JSON.stringify(history)}::jsonb, true)
      ON CONFLICT (id) DO NOTHING`;
  }
}
