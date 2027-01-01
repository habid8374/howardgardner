import { planetarioInput } from "@/lib/server/validate";
import { campusAccepts } from "@/lib/server/db";
import { insertPlanetario } from "@/lib/server/planetario";
import { clientIp, fail, json, sameOrigin } from "@/lib/server/http";
import { hit } from "@/lib/server/rate";
import { mailNewPlanetario } from "@/lib/server/mail";

/* Solicitud del planetario para una comunidad («Planetario va a la plaza»). Llega a su bandeja del panel. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "origin" }, 403);
  try {
    if (Number(req.headers.get("content-length") || 0) > 16 * 1024) return json({ error: "invalid" }, 413);
    const parsed = planetarioInput.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: "invalid" }, 400);
    const d = parsed.data;
    if (!(await campusAccepts(d.campus))) return json({ error: "invalid" }, 400);

    const wait = await hit(`planetario:${clientIp(req)}`, 5, 3600);
    if (wait) return json({ error: "rate", wait }, 429);
    // Campo trampa para robots: se responde como si todo estuviera bien
    if (d.website) return json({ id: "PLAN-2027-0000", createdAt: new Date().toISOString() }, 201);

    const r = await insertPlanetario(d);
    await mailNewPlanetario(r);
    return json({ id: r.id, createdAt: r.createdAt }, 201);
  } catch (err) {
    return fail(err, "planetario");
  }
}
