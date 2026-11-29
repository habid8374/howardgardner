import { get } from "@vercel/blob";
import { fail, json } from "@/lib/server/http";
import { getRow } from "@/lib/server/mural";

/* Descarga pública de la circular de una publicación del mural (solo si está publicada). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    if (!/^m[a-z0-9]{6,30}$/.test(id)) return json({ error: "notfound" }, 404);
    const row = await getRow(id);
    if (!row?.published || !row.attachment_path) return json({ error: "notfound" }, 404);
    const file = await get(row.attachment_path, { access: "private" });
    if (!file || file.statusCode !== 200 || !file.stream) return json({ error: "notfound" }, 404);
    const name = encodeURIComponent(row.attachment || "circular");
    const inline = file.blob.contentType === "application/pdf" || file.blob.contentType?.startsWith("image/");
    return new Response(file.stream, {
      headers: {
        "Content-Type": file.blob.contentType || "application/octet-stream",
        "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${name}`,
        "Cache-Control": "public, max-age=300",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    return fail(err, "mural_descarga");
  }
}
