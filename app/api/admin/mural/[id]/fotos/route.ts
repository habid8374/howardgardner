import { randomBytes } from "node:crypto";
import { put } from "@vercel/blob";
import { MURAL_MAX_PHOTOS } from "@/lib/records";
import { audit, canAccess } from "@/lib/server/db";
import { clientIp, fail, json, requireStaff } from "@/lib/server/http";
import { getRow, setPhotos } from "@/lib/server/mural";

type Ctx = { params: Promise<{ id: string }> };

/* Agrega UNA foto al álbum de una publicación (el panel las sube de a una, ya reducidas en el navegador).
   Aquí se revisa que sea una imagen real, se corrige la orientación, se le QUITAN LOS METADATOS
   (ubicación GPS, cámara, fecha) y se guardan dos tamaños en WEBP en el almacenamiento privado. */
const MAX_MB = 8;
const ACCEPT = ["image/jpeg", "image/png", "image/webp"];

export async function POST(req: Request, { params }: Ctx) {
  const user = await requireStaff(req, { write: true, need: { area: "mural" } });
  if (user instanceof Response) return user;
  try {
    const { id } = await params;
    const row = await getRow(id);
    if (!row || (row.campus && !canAccess(user, row.campus))) return json({ error: "notfound" }, 404);
    const photos = row.photos ?? [];
    if (photos.length >= MURAL_MAX_PHOTOS) return json({ error: "toomany" }, 400);

    const form = await req.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) return json({ error: "invalid", fields: ["file"] }, 400);
    if (!ACCEPT.includes(file.type)) return json({ error: "phototype" }, 400);
    if (file.size > MAX_MB * 1024 * 1024) return json({ error: "photosize" }, 400);
    const buf = Buffer.from(await file.arrayBuffer());
    const head = buf.subarray(0, 12).toString("latin1");
    const real = (buf[0] === 0xff && buf[1] === 0xd8) || head.startsWith("\x89PNG") || (head.startsWith("RIFF") && head.slice(8, 12) === "WEBP");
    if (!real) return json({ error: "phototype" }, 400);

    const { default: sharp } = await import("sharp");
    // limitInputPixels evita imágenes gigantes hechas para agotar la memoria
    const base = sharp(buf, { limitInputPixels: 60_000_000, failOn: "error" }).rotate();
    const big = await base.clone().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
    const small = await base.clone().resize({ width: 640, height: 640, fit: "inside", withoutEnlargement: true }).webp({ quality: 72 }).toBuffer();

    const key = randomBytes(16).toString("hex");
    const [g, t] = await Promise.all([
      put(`mural/fotos/${key}.webp`, big.data, { access: "private", contentType: "image/webp", addRandomSuffix: false }),
      put(`mural/fotos/${key}-t.webp`, small, { access: "private", contentType: "image/webp", addRandomSuffix: false }),
    ]);
    const photo = { id: randomBytes(6).toString("hex"), path: g.pathname, thumb: t.pathname, w: big.info.width, h: big.info.height };
    const post = await setPhotos(id, [...photos, photo]);
    await audit(user.username, "mural_foto", id, clientIp(req));
    return json(post);
  } catch (err) {
    if (err instanceof Error && /Input buffer|unsupported image|pixel limit/i.test(err.message)) return json({ error: "phototype" }, 400);
    return fail(err, "mural_foto");
  }
}
