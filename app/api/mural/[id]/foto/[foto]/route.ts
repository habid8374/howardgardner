import { get } from "@vercel/blob";
import { currentUser } from "@/lib/server/auth";
import { fail, json } from "@/lib/server/http";
import { getRow } from "@/lib/server/mural";

/* Foto del álbum de una publicación del mural. Los padres solo ven fotos de publicaciones publicadas;
   el personal del colegio con sesión también ve las de borradores (para la vista previa del panel). */
export async function GET(req: Request, { params }: { params: Promise<{ id: string; foto: string }> }) {
  try {
    const { id, foto } = await params;
    if (!/^m[a-z0-9]{6,30}$/.test(id) || !/^[a-f0-9]{12}$/.test(foto)) return json({ error: "notfound" }, 404);
    const row = await getRow(id);
    const photo = row?.photos?.find((p) => p.id === foto);
    if (!row || !photo) return json({ error: "notfound" }, 404);
    if (!row.published && !(await currentUser())) return json({ error: "notfound" }, 404);
    const small = new URL(req.url).searchParams.get("s") === "t";
    const file = await get(small ? photo.thumb : photo.path, { access: "private" });
    if (!file || file.statusCode !== 200 || !file.stream) return json({ error: "notfound" }, 404);
    return new Response(file.stream, {
      headers: {
        "Content-Type": "image/webp",
        // Cada foto tiene un identificador único que nunca se reutiliza: se puede guardar en caché un día
        "Cache-Control": row.published ? "public, max-age=86400, stale-while-revalidate=604800" : "private, no-store",
        "Content-Disposition": `inline; filename="howard-gardner-${foto}.webp"`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    return fail(err, "mural_foto_ver");
  }
}
