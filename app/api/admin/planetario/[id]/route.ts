import { planetarioPatch } from "@/lib/server/validate";
import { audit, canAccess, sql } from "@/lib/server/db";
import { getPlanetarioRow, toRequest } from "@/lib/server/planetario";
import { clientIp, fail, json, requireStaff } from "@/lib/server/http";
import type { HistoryEntry, Note } from "@/lib/records";

/* Cambiar el estado, la fecha acordada o agregar una nota a una solicitud del planetario. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireStaff(req, { write: true, need: { area: "planetario" } });
  if (user instanceof Response) return user;
  try {
    const { id } = await params;
    const parsed = planetarioPatch.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: "invalid" }, 400);
    const row = await getPlanetarioRow(id);
    if (!row || !canAccess(user, row.campus)) return json({ error: "notfound" }, 404);

    const at = new Date().toISOString();
    const d = parsed.data;
    const history: HistoryEntry[] = [];
    if (d.status && d.status !== row.status) history.push({ at, field: "status", value: d.status, by: user.name });
    if (d.scheduledFor !== undefined && d.scheduledFor !== row.scheduled_for) history.push({ at, field: "scheduled", value: d.scheduledFor, by: user.name });
    const notes: Note[] = d.note ? [{ at, text: d.note, by: user.name }] : [];

    const rows = await sql`
      UPDATE planetario_requests SET
        status = COALESCE(${d.status ?? null}, status),
        scheduled_for = COALESCE(${d.scheduledFor ?? null}, scheduled_for),
        notes = notes || ${JSON.stringify(notes)}::jsonb,
        history = history || ${JSON.stringify(history)}::jsonb
      WHERE id = ${id} RETURNING *`;
    await audit(user.username, "planetario_cambio", id, clientIp(req));
    return json(toRequest(rows[0] as Parameters<typeof toRequest>[0]));
  } catch (err) {
    return fail(err, "planetario_patch");
  }
}
