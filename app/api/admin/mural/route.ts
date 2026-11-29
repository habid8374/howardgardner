import { muralInput } from "@/lib/server/validate";
import { audit, canAccess } from "@/lib/server/db";
import { clientIp, fail, json, requireStaff } from "@/lib/server/http";
import { createPost, listAll } from "@/lib/server/mural";

/* Mural de familias: listar todas las publicaciones (también borradores) y crear una nueva. */
export async function GET(req: Request) {
  const user = await requireStaff(req, { need: { area: "mural" } });
  if (user instanceof Response) return user;
  try {
    const posts = (await listAll()).filter((p) => !p.campus || canAccess(user, p.campus));
    return json({ posts });
  } catch (err) {
    return fail(err, "mural_lista");
  }
}

export async function POST(req: Request) {
  const user = await requireStaff(req, { write: true, need: { area: "mural" } });
  if (user instanceof Response) return user;
  try {
    const parsed = muralInput.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: "invalid", fields: parsed.error.issues.map((i) => i.path.join(".")) }, 400);
    // Un usuario de una sola sede solo publica para su sede
    const data = user.campus ? { ...parsed.data, campus: user.campus } : parsed.data;
    const post = await createPost(data, user.name);
    await audit(user.username, "mural_publicado", post.id, clientIp(req));
    return json(post, 201);
  } catch (err) {
    return fail(err, "mural_crear");
  }
}
