import { del } from "@vercel/blob";
import { audit, canAccess } from "@/lib/server/db";
import { clientIp, fail, json, requireStaff } from "@/lib/server/http";
import { getRow, setPhotos } from "@/lib/server/mural";

type Ctx = { params: Promise<{ id: string; foto: string }> };

async function load(req: Request, params: Ctx["params"]) {
  const user = await requireStaff(req, { write: true, need: { area: "mural" } });
  if (user instanceof Response) return { res: user };
  const { id, foto } = await params;
  const row = await getRow(id);
  if (!row || (row.campus && !canAccess(user, row.campus))) return { res: json({ error: "notfound" }, 404) };
  const photos = row.photos ?? [];
  const i = photos.findIndex((p) => p.id === foto);
  if (i < 0) return { res: json({ error: "notfound" }, 404) };
  return { user, id, photos, i };
}

/* Quitar una foto del álbum (se borra también del almacenamiento). */
export async function DELETE(req: Request, { params }: Ctx) {
  try {
    const r = await load(req, params);
    if ("res" in r) return r.res;
    const gone = r.photos[r.i];
    await del([gone.path, gone.thumb]).catch(() => {});
    const post = await setPhotos(r.id, r.photos.filter((_, j) => j !== r.i));
    await audit(r.user.username, "mural_foto_borrada", r.id, clientIp(req));
    return json(post);
  } catch (err) {
    return fail(err, "mural_foto_borrar");
  }
}

/* Usar esta foto como portada (pasa a ser la primera del álbum). */
export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const r = await load(req, params);
    if ("res" in r) return r.res;
    const post = await setPhotos(r.id, [r.photos[r.i], ...r.photos.filter((_, j) => j !== r.i)]);
    return json(post);
  } catch (err) {
    return fail(err, "mural_foto_portada");
  }
}
