// Dibujo en línea del frente de un colegio (fachada con columnas, entrada con escudo,
// bandera, gradas y palmas), para el fondo del podio. Solo trazo, sin relleno.
export default function ColegioLinea({ className = "" }: { className?: string }) {
  const columnas = [200, 250, 300, 500, 550, 600];
  const ventanas = [225, 275, 525, 575];
  const palma = (x: number, alto: number, lado: 1 | -1) => {
    const top = 250 - alto;
    const c = x + lado * 14;
    return (
      <g key={x}>
        <path d={`M${x} 250 C ${x + lado * 4} ${250 - alto * 0.5}, ${c - lado * 4} ${top + 24}, ${c} ${top}`} />
        {[-1, 1].map((s) => (
          <g key={s}>
            <path d={`M${c} ${top} C ${c + s * 20} ${top - 16}, ${c + s * 42} ${top - 8}, ${c + s * 54} ${top + 14}`} />
            <path d={`M${c} ${top} C ${c + s * 16} ${top - 4}, ${c + s * 34} ${top + 10}, ${c + s * 40} ${top + 34}`} />
          </g>
        ))}
        <path d={`M${c} ${top} C ${c - 4} ${top - 20}, ${c + 6} ${top - 30}, ${c + 10} ${top - 34}`} />
      </g>
    );
  };

  return (
    <svg viewBox="0 0 800 262" className={className} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <g vectorEffect="non-scaling-stroke">
        {/* Suelo y gradas */}
        <path d="M20 250 H780" />
        <path d="M330 250 V242 H470 V250 M342 242 V235 H458 V242" />

        {/* Edificio principal */}
        <path d="M170 250 V122 H630 V250" />
        <path d="M160 122 H640 V112 H160 Z" />
        {columnas.map((x) => (
          <path key={x} d={`M${x - 3} 130 V250 M${x + 3} 130 V250 M${x - 7} 130 H${x + 7}`} />
        ))}
        {ventanas.map((x) => (
          <g key={x}>
            <rect x={x - 12} y={140} width={24} height={30} rx={2} />
            <rect x={x - 12} y={190} width={24} height={30} rx={2} />
          </g>
        ))}

        {/* Cuerpo central con frontón y el escudo */}
        <path d="M340 122 V62 H460 V122" />
        <path d="M332 62 L400 26 L468 62 Z" />
        <circle cx="400" cy="90" r="15" />
        <path d="M393 86 H407 M400 80 V100" />
        <path d="M378 235 V196 A22 22 0 0 1 422 196 V235" />
        <path d="M400 174 V235" />

        {/* Bandera */}
        <path d="M528 112 V22" />
        <path d="M528 24 C 544 18, 556 32, 578 26 V52 C 556 58, 544 44, 528 50" />

        {/* Palmas a los lados */}
        {palma(70, 150, 1)}
        {palma(118, 112, -1)}
        {palma(690, 118, 1)}
        {palma(738, 156, -1)}
      </g>
    </svg>
  );
}
