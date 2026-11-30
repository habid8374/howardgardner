/* Color e ícono de cada categoría del mural (sitio, inicio y panel). */
import { BellRing, CalendarDays, FileText, Megaphone, Trophy, type LucideIcon } from "lucide-react";
import type { MuralKind } from "@/lib/records";

export const KIND_STYLE: Record<MuralKind, { icon: LucideIcon; color: string; soft: string }> = {
  comunicado: { icon: Megaphone, color: "#1a3278", soft: "#e4e9f7" },
  circular: { icon: FileText, color: "#14857a", soft: "#dff2ef" },
  evento: { icon: CalendarDays, color: "#b9861a", soft: "#f8ecd0" },
  recordatorio: { icon: BellRing, color: "#c4552f", soft: "#f9e3da" },
  logro: { icon: Trophy, color: "#7650c9", soft: "#ece5fa" },
};
