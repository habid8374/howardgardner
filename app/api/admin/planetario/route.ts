import { listPlanetario } from "@/lib/server/planetario";
import { fail, json, requireStaff } from "@/lib/server/http";

/* Bandeja de solicitudes del planetario (permiso: planetario). Cada usuario ve solo su sede si tiene una. */
export async function GET(req: Request) {
  const user = await requireStaff(req, { need: { area: "planetario" } });
  if (user instanceof Response) return user;
  try {
    return json({ requests: await listPlanetario(user) });
  } catch (err) {
    return fail(err, "planetario_list");
  }
}
