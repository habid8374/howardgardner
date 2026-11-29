import { randomBytes } from "node:crypto";
import { del, put } from "@vercel/blob";
import { ALLOWED_FILE_TYPES, MAX_FILE_MB, clean } from "@/lib/records";
import { audit, canAccess } from "@/lib/server/db";
import { clientIp, fail, json, requireStaff } from "@/lib/server/http";
import { getRow, setAttachment } from "@/lib/server/mural";

type Ctx = { params: Promise<{ id: string }> };
const EXT: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/* Adjuntar una circular (PDF o imagen) a una publicación del mural. Se guarda en almacenamiento privado
   y los padres la descargan por /api/mural/[id]/adjunto solo si la publicación está publicada. */
export async function POST(req: Request, { params }: Ctx) {
  const user = await requireStaff(req, { write: true, need: { area: "mural" } });
  if (user instanceof Response) return user;
  try {
    const { id } = await params;
    const row = await getRow(id);
    if (!row || (row.campus && !canAccess(user, row.campus))) return json({ error: "notfound" }, 404);
    const form = await req.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) return json({ error: "invalid", fields: ["file"] }, 400);
    const type = file.type;
    if (!ALLOWED_FILE_TYPES.includes(type)) return json({ error: "filetype" }, 400);
    if (file.size > MAX_FILE_MB * 1024 * 1024) return json({ error: "filesize" }, 400);
    const buf = Buffer.from(await file.arrayBuffer());
    // Revisión del contenido real (no solo la extensión): PDF, JPG, PNG o WEBP
    const head = buf.subarray(0, 12).toString("latin1");
    const ok = type === "application/pdf" ? head.startsWith("%PDF")
      : type === "image/png" ? head.startsWith("\x89PNG")
      : type === "image/jpeg" ? buf[0] === 0xff && buf[1] === 0xd8
      : head.startsWith("RIFF") && head.slice(8, 12) === "WEBP";
    if (!ok) return json({ error: "filetype" }, 400);
    const blob = await put(`mural/${randomBytes(16).toString("hex")}.${EXT[type]}`, buf, { access: "private", contentType: type, addRandomSuffix: false });
    if (row.attachment_path) await del(row.attachment_path).catch(() => {});
    const post = await setAttachment(id, clean(file.name, 120) || `circular.${EXT[type]}`, blob.pathname);
    await audit(user.username, "mural_adjunto", id, clientIp(req));
    return json(post);
  } catch (err) {
    return fail(err, "mural_adjunto");
  }
}

export async function DELETE(req: Request, { params }: Ctx) {
  const user = await requireStaff(req, { write: true, need: { area: "mural" } });
  if (user instanceof Response) return user;
  try {
    const { id } = await params;
    const row = await getRow(id);
    if (!row || (row.campus && !canAccess(user, row.campus))) return json({ error: "notfound" }, 404);
    if (row.attachment_path) await del(row.attachment_path).catch(() => {});
    const post = await setAttachment(id, "", "");
    return json(post);
  } catch (err) {
    return fail(err, "mural_adjunto_borrar");
  }
}
