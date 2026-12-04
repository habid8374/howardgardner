import { del } from "@vercel/blob";
import { muralInput } from "@/lib/server/validate";
import { audit, canAccess } from "@/lib/server/db";
import { clientIp, fail, json, requireStaff } from "@/lib/server/http";
import { deletePost, getRow, updatePost } from "@/lib/server/mural";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const user = await requireStaff(req, { write: true, need: { area: "mural" } });
  if (user instanceof Response) return user;
  try {
    const { id } = await params;
    const row = await getRow(id);
    if (!row || (row.campus && !canAccess(user, row.campus))) return json({ error: "notfound" }, 404);
    const parsed = muralInput.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: "invalid", fields: parsed.error.issues.map((i) => i.path.join(".")) }, 400);
    const data = user.campus ? { ...parsed.data, campus: user.campus } : parsed.data;
    const post = await updatePost(id, data);
    await audit(user.username, "mural_editado", id, clientIp(req));
    return json(post);
  } catch (err) {
    return fail(err, "mural_editar");
  }
}

export async function DELETE(req: Request, { params }: Ctx) {
  const user = await requireStaff(req, { write: true, need: { area: "mural" } });
  if (user instanceof Response) return user;
  try {
    const { id } = await params;
    const row = await getRow(id);
    if (!row || (row.campus && !canAccess(user, row.campus))) return json({ error: "notfound" }, 404);
    // Se borran también los archivos guardados: la circular y todas las fotos del álbum
    const paths = [row.attachment_path, ...(row.photos ?? []).flatMap((f) => [f.path, f.thumb])].filter(Boolean);
    if (paths.length) await del(paths).catch(() => {});
    await deletePost(id);
    await audit(user.username, "mural_borrado", id, clientIp(req));
    return json({ ok: true });
  } catch (err) {
    return fail(err, "mural_borrar");
  }
}
