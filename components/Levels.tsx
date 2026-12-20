/* Niveles de formación según el sistema educativo colombiano (MEN).
   TODO(CLIENTE): confirmar grados ofrecidos y edades de ingreso. */
import type { Dict } from "@/lib/dictionaries";
import VitrinaNiveles from "./VitrinaNiveles";

export default function Levels({ t }: { t: Dict }) {
  return <VitrinaNiveles l={t.levels} />;
}
