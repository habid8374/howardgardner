import * as THREE from "three";

export type Punto2D = { x: number; y: number; visible: boolean };
export type Escena = { ir: (id: string) => void; zoom: (f: number) => void; inicio: () => void; destruir: () => void };

// Textura circular suave para las estrellas (evita cuadros)
let disco: THREE.Texture | null = null;
export function texturaDisco() {
  if (disco) return disco;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(0.25, "rgba(255,255,255,0.75)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  disco = new THREE.CanvasTexture(c);
  return disco;
}

// Fondo de estrellas lejanas en una esfera
export function estrellasFondo(n: number, radio: number) {
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const u = Math.random() * 2 - 1, t = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    pos.set([s * Math.cos(t) * radio, u * radio, s * Math.sin(t) * radio], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  return new THREE.Points(geo, new THREE.PointsMaterial({
    size: 0.35, map: texturaDisco(), transparent: true, opacity: 0.8, depthWrite: false, color: 0xdfe6ff, sizeAttenuation: true,
  }));
}
