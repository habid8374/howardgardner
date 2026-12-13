import "server-only";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { dbReady, sql } from "./db";
import type { MuralInput, MuralKind, MuralPhoto, MuralPost } from "@/lib/records";

/* Mural de familias. La tabla se crea sola la primera vez que se usa (CREATE TABLE IF NOT EXISTS),
   así no hace falta correr el script de base de datos para activarlo. */
let ready: Promise<void> | null = null;
function ensureTable() {
  ready ??= (async () => {
    await sql`CREATE TABLE IF NOT EXISTS mural_posts (
      id text PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
      kind text NOT NULL, title_es text NOT NULL, title_en text NOT NULL DEFAULT '', body_es text NOT NULL DEFAULT '',
      body_en text NOT NULL DEFAULT '', event_date date, event_time text NOT NULL DEFAULT '', place text NOT NULL DEFAULT '',
      pinned boolean NOT NULL DEFAULT false, published boolean NOT NULL DEFAULT true, campus text,
      attachment text NOT NULL DEFAULT '', attachment_path text NOT NULL DEFAULT '', author text NOT NULL DEFAULT ''
    )`;
    await sql`CREATE INDEX IF NOT EXISTS mural_posts_pub_idx ON mural_posts (published, pinned DESC, created_at DESC)`;
    await sql`ALTER TABLE mural_posts ADD COLUMN IF NOT EXISTS photos jsonb NOT NULL DEFAULT '[]'`;
  })().catch((e) => { ready = null; throw e; });
  return ready;
}

type Row = {
  id: string; created_at: string | Date; updated_at: string | Date; kind: MuralKind; title_es: string; title_en: string;
  body_es: string; body_en: string; event_date: string | Date | null; event_time: string; place: string;
  pinned: boolean; published: boolean; campus: string | null; attachment: string; attachment_path: string; author: string;
  photos: StoredPhoto[] | null;
};
/** Foto guardada: rutas privadas en Vercel Blob de la versión grande y la miniatura. */
export type StoredPhoto = MuralPhoto & { path: string; thumb: string };

const iso = (d: string | Date) => new Date(d).toISOString();
// La fecha del evento es solo día (sin hora): se devuelve como AAAA-MM-DD, sin corrimiento de zona horaria
const day = (d: string | Date | null) => (!d ? "" : typeof d === "string" ? d.slice(0, 10) : d.toISOString().slice(0, 10));

export const toPost = (r: Row): MuralPost => ({
  id: r.id, createdAt: iso(r.created_at), updatedAt: iso(r.updated_at), kind: r.kind,
  titleEs: r.title_es, titleEn: r.title_en, bodyEs: r.body_es, bodyEn: r.body_en,
  eventDate: day(r.event_date), eventTime: r.event_time, place: r.place, pinned: r.pinned, published: r.published,
  campus: r.campus, attachment: r.attachment, hasFile: Boolean(r.attachment_path),
  isImage: /\.(jpe?g|png|webp)$/i.test(r.attachment_path), author: r.author,
  photos: (r.photos ?? []).map(({ id, w, h }) => ({ id, w, h })),
});

/** Publicaciones visibles para los padres (las fijadas primero, luego las más recientes). */
export async function listPublished(): Promise<MuralPost[]> {
  if (!dbReady) return [];
  try {
    await ensureTable();
    const rows = (await sql`SELECT * FROM mural_posts WHERE published ORDER BY pinned DESC, created_at DESC LIMIT 200`) as Row[];
    return rows.map(toPost);
  } catch (err) {
    console.error("[mural_publico]", err);
    return [];
  }
}

export async function listAll(): Promise<MuralPost[]> {
  await ensureTable();
  const rows = (await sql`SELECT * FROM mural_posts ORDER BY pinned DESC, created_at DESC LIMIT 500`) as Row[];
  return rows.map(toPost);
}

export async function getRow(id: string): Promise<Row | undefined> {
  await ensureTable();
  const rows = (await sql`SELECT * FROM mural_posts WHERE id = ${id}`) as Row[];
  return rows[0];
}

export async function createPost(p: MuralInput, author: string): Promise<MuralPost> {
  await ensureTable();
  const id = `m${Date.now().toString(36)}${randomBytes(3).toString("hex")}`;
  const rows = (await sql`INSERT INTO mural_posts (id, kind, title_es, title_en, body_es, body_en, event_date, event_time, place, pinned, published, campus, author)
    VALUES (${id}, ${p.kind}, ${p.titleEs}, ${p.titleEn}, ${p.bodyEs}, ${p.bodyEn}, ${p.eventDate || null}, ${p.eventTime}, ${p.place},
      ${p.pinned}, ${p.published}, ${p.campus}, ${author})
    RETURNING *`) as Row[];
  refresh();
  return toPost(rows[0]);
}

export async function updatePost(id: string, p: MuralInput): Promise<MuralPost | null> {
  await ensureTable();
  const rows = (await sql`UPDATE mural_posts SET kind = ${p.kind}, title_es = ${p.titleEs}, title_en = ${p.titleEn}, body_es = ${p.bodyEs},
      body_en = ${p.bodyEn}, event_date = ${p.eventDate || null}, event_time = ${p.eventTime}, place = ${p.place}, pinned = ${p.pinned},
      published = ${p.published}, campus = ${p.campus}, updated_at = now()
    WHERE id = ${id} RETURNING *`) as Row[];
  refresh();
  return rows[0] ? toPost(rows[0]) : null;
}

export async function setAttachment(id: string, name: string, path: string): Promise<MuralPost | null> {
  const rows = (await sql`UPDATE mural_posts SET attachment = ${name}, attachment_path = ${path}, updated_at = now() WHERE id = ${id} RETURNING *`) as Row[];
  refresh();
  return rows[0] ? toPost(rows[0]) : null;
}

export async function setPhotos(id: string, photos: StoredPhoto[]): Promise<MuralPost | null> {
  const rows = (await sql`UPDATE mural_posts SET photos = ${JSON.stringify(photos)}::jsonb, updated_at = now() WHERE id = ${id} RETURNING *`) as Row[];
  refresh();
  return rows[0] ? toPost(rows[0]) : null;
}

export async function deletePost(id: string) {
  await ensureTable();
  await sql`DELETE FROM mural_posts WHERE id = ${id}`;
  refresh();
}

/* El mural público se regenera en la siguiente visita después de cada cambio */
function refresh() {
  // El menú (megamenú y buscador) también muestra el mural: se regenera todo el sitio público
  try { revalidatePath("/[lang]", "layout"); } catch {}
}

/* Solo para ver el diseño en una copia local sin base de datos (MURAL_EJEMPLOS=1). Nunca se usa en producción. */
export function samplePosts(): MuralPost[] {
  const d = (n: number) => { const x = new Date(); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
  const base = { photos: [], titleEn: "", bodyEn: "", eventDate: "", eventTime: "", place: "", pinned: false, published: true, campus: null, attachment: "", hasFile: false, isImage: false, author: "Ejemplo" };
  const at = (n: number) => new Date(Date.now() - n * 86400000).toISOString();
  return [
    { ...base, id: "mej1", createdAt: at(0), updatedAt: at(0), kind: "comunicado", pinned: true, titleEs: "[Ejemplo] Horario especial de salida el viernes",
      bodyEs: "Queridas familias: el viernes la jornada termina a las 11:00 a. m. por la jornada pedagógica de docentes. Les pedimos recoger puntualmente a los estudiantes." },
    { ...base, id: "mej2", createdAt: at(1), updatedAt: at(1), kind: "evento", eventDate: d(3), eventTime: "8:00 a. m.", place: "Patio principal", titleEs: "[Ejemplo] Izada de bandera y presentación cultural",
      bodyEs: "Los esperamos para acompañar a nuestros estudiantes en la izada de bandera. Habrá presentación de danzas y lectura de poesía en inglés." },
    { ...base, id: "mej3", createdAt: at(2), updatedAt: at(2), kind: "circular", hasFile: true, attachment: "circular.pdf", titleEs: "[Ejemplo] Circular: uniformes y útiles 2027",
      bodyEs: "Compartimos la lista de útiles y las indicaciones sobre el uniforme para el año escolar 2027. Descarguen la circular completa en PDF." },
    { ...base, id: "mej4", createdAt: at(2), updatedAt: at(2), kind: "recordatorio", eventDate: d(1), titleEs: "[Ejemplo] Mañana: traer la autorización de la salida pedagógica",
      bodyEs: "Recuerden enviar firmada la autorización para la salida pedagógica de primaria." },
    { ...base, id: "mej5", createdAt: at(4), updatedAt: at(4), kind: "logro", titleEs: "[Ejemplo] ¡Felicitaciones a nuestros estudiantes!",
      bodyEs: "Estamos muy orgullosos de nuestros estudiantes por su participación en el concurso de deletreo en inglés. ¡Gracias, familias, por acompañarlos en cada paso! Este logro es de toda la comunidad gardnerista, que cada día demuestra que cada niño es inteligente a su manera y que con esfuerzo y cariño se llega muy lejos." },
    { ...base, id: "mej6", createdAt: at(5), updatedAt: at(5), kind: "evento", eventDate: d(12), eventTime: "2:00 p. m.", place: "Auditorio", titleEs: "[Ejemplo] Reunión de padres de familia",
      bodyEs: "Entrega de informes del periodo y espacio para conversar con los directores de grupo." },
  ] as MuralPost[];
}
