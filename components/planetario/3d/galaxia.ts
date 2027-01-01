// Vía Láctea en 3D: modelo ilustrativo con núcleo, barra, cuatro brazos en espiral,
// el Brazo de Orión (donde está el Sol) y el halo con cúmulos globulares.
// Escala: 1 unidad = 1.000 años luz.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { estrellasFondo, type Escena, type Punto2D } from "./comun";

const B = 0.268; // espiral logarítmica (inclinación de unos 15°)
const R0 = 4;
const brazo = (r: number, desfase: number) => Math.log(r / R0) / B + desfase;
const enBrazo = (r: number, desfase: number, y = 0) => {
  const a = brazo(r, desfase);
  return new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a));
};

// Brazos: Escudo-Centauro y Perseo (principales), Sagitario y Norma (secundarios)
const BRAZOS: [number, number][] = [[0, 1], [Math.PI, 1], [Math.PI / 2, 0.5], [(3 * Math.PI) / 2, 0.5]];
const SOL = enBrazo(26, (Math.PI * 3) / 4 + 0.1);

export const PUNTOS_GALAXIA: Record<string, THREE.Vector3> = {
  centro: new THREE.Vector3(0, 0, 0),
  aqui: SOL,
  perseo: enBrazo(33, Math.PI),
  escudo: enBrazo(18, 0),
  halo: new THREE.Vector3(-18, 34, 22),
};

function gauss() {
  let u = 0, v = 0;
  while (!u) u = Math.random();
  while (!v) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

const VERT = `
attribute float tam; attribute vec3 col; varying vec3 vCol; uniform float escala; uniform float pr;
void main() {
  vCol = col;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  // Las estrellas no crecen más de unos pocos píxeles; el gas sí puede ser grande
  float maxS = tam > 10.0 ? 220.0 : 6.0 * pr;
  gl_PointSize = clamp(tam * escala / -mv.z, 1.0, maxS);
  // Lo que queda pegado a la cámara se desvanece
  vCol *= smoothstep(0.2, 2.5, -mv.z);
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = `
varying vec3 vCol;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  gl_FragColor = vec4(vCol * a, a);
}`;

function nube(n: number, movil: boolean) {
  const pos: number[] = [], col: number[] = [], tam: number[] = [];
  const c = new THREE.Color();
  const push = (p: THREE.Vector3, color: THREE.Color, t: number) => { pos.push(p.x, p.y, p.z); col.push(color.r, color.g, color.b); tam.push(t); };
  const amarillo = new THREE.Color("#ffd9a0"), blanco = new THREE.Color("#eef2ff"), azul = new THREE.Color("#9fb8ff"), rosa = new THREE.Color("#ff9ec4");

  // Núcleo (bulbo) y barra
  for (let i = 0; i < n * 0.16; i++) {
    const r = Math.abs(gauss()) * 3.2;
    const u = Math.random() * 2 - 1, t = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    push(new THREE.Vector3(s * Math.cos(t) * r, u * r * 0.55, s * Math.sin(t) * r), c.copy(amarillo).lerp(blanco, Math.random() * 0.3), 2.2 + Math.random() * 2);
  }
  for (let i = 0; i < n * 0.08; i++) {
    const x = gauss() * 4.2;
    const p = new THREE.Vector3(x, gauss() * 0.5, gauss() * 1.1).applyAxisAngle(new THREE.Vector3(0, 1, 0), -0.47);
    push(p, c.copy(amarillo).lerp(blanco, 0.3 + Math.random() * 0.3), 1.8 + Math.random() * 1.5);
  }
  // Brazos
  const totalPeso = BRAZOS.reduce((a, [, w]) => a + w, 0);
  for (const [desfase, peso] of BRAZOS) {
    const m = Math.floor((n * 0.62 * peso) / totalPeso);
    for (let i = 0; i < m; i++) {
      const r = R0 + Math.pow(Math.random(), 0.8) * 47;
      const a = brazo(r, desfase) + gauss() * 0.05;
      const ancho = 0.55 + r * 0.028;
      const p = new THREE.Vector3(r * Math.cos(a) + gauss() * ancho, gauss() * (0.35 + r * 0.006), r * Math.sin(a) + gauss() * ancho);
      const joven = Math.random();
      const color = joven < 0.035 ? rosa : c.copy(blanco).lerp(azul, joven * 0.8);
      push(p, color.clone(), joven < 0.035 ? 4 : 1.2 + Math.random() * 1.8);
    }
  }
  // Gas y polvo: nubes grandes y tenues a lo largo de los brazos (dan el brillo de foto)
  const gas = new THREE.Color("#6f8fff"), nebulosa = new THREE.Color("#ff7aa8");
  for (const [desfase, peso] of BRAZOS) {
    for (let i = 0; i < (movil ? 160 : 260) * peso; i++) {
      const r = R0 + 2 + Math.random() * 42;
      const a = brazo(r, desfase) + gauss() * 0.04;
      const p = new THREE.Vector3(r * Math.cos(a) + gauss() * 1.2, gauss() * 0.3, r * Math.sin(a) + gauss() * 1.2);
      const rosa = Math.random() < 0.12;
      push(p, (rosa ? nebulosa : gas).clone().multiplyScalar(rosa ? 0.07 : 0.045), 60 + Math.random() * 70);
    }
  }
  // Brazo de Orión: el pequeño brazo donde está el Sol
  for (let i = 0; i < n * 0.04; i++) {
    const r = 22 + Math.random() * 9;
    const a = brazo(r, (Math.PI * 3) / 4 + 0.1) + gauss() * 0.05;
    push(new THREE.Vector3(r * Math.cos(a) + gauss() * 0.9, gauss() * 0.35, r * Math.sin(a) + gauss() * 0.9), c.copy(blanco).lerp(azul, Math.random() * 0.5), 1.2 + Math.random() * 1.4);
  }
  // Disco difuso entre brazos
  for (let i = 0; i < n * 0.05; i++) {
    const r = 3 + Math.random() * 48, a = Math.random() * Math.PI * 2;
    push(new THREE.Vector3(r * Math.cos(a), gauss() * 0.6, r * Math.sin(a)), c.copy(blanco).lerp(amarillo, Math.random() * 0.4), 0.9 + Math.random());
  }
  // Halo y cúmulos globulares
  for (let i = 0; i < n * 0.02; i++) {
    const r = 20 + Math.random() * 45;
    const u = Math.random() * 2 - 1, t = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    push(new THREE.Vector3(s * Math.cos(t) * r, u * r * 0.8, s * Math.sin(t) * r), c.copy(amarillo), 0.9);
  }
  for (let k = 0; k < (movil ? 90 : 150); k++) {
    const r = 8 + Math.random() * 45;
    const u = Math.random() * 2 - 1, t = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    const centro = new THREE.Vector3(s * Math.cos(t) * r, u * r * 0.85, s * Math.sin(t) * r);
    for (let j = 0; j < 14; j++) push(centro.clone().add(new THREE.Vector3(gauss(), gauss(), gauss()).multiplyScalar(0.25)), c.copy(amarillo).lerp(blanco, 0.2), 1.5);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("col", new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute("tam", new THREE.Float32BufferAttribute(tam, 1));
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, uniforms: { escala: { value: 60 }, pr: { value: 1 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  return new THREE.Points(geo, mat);
}

// Resplandor del centro
function resplandor() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,226,170,0.9)");
  r.addColorStop(0.3, "rgba(255,200,140,0.35)");
  r.addColorStop(1, "rgba(255,200,140,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  s.scale.set(22, 22, 1);
  return s;
}

const VISTAS: Record<string, { dist: number; alto: number }> = {
  centro: { dist: 16, alto: 0.55 }, aqui: { dist: 9, alto: 0.6 }, perseo: { dist: 22, alto: 0.7 }, escudo: { dist: 22, alto: 0.7 }, halo: { dist: 95, alto: 0.25 },
};

export function montarGalaxia(canvas: HTMLCanvasElement, opts: { movil: boolean; quieto: boolean; onPuntos: (p: Record<string, Punto2D>) => void; onListo: () => void }): Escena & { viaje: () => void } {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, opts.movil ? 1.5 : 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1000);
  const INICIO = new THREE.Vector3(0, 62, 88).multiplyScalar(opts.movil ? 1.25 : 1);
  camera.position.copy(INICIO);

  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.rotateSpeed = 0.5;
  controls.minDistance = 3;
  controls.maxDistance = 220;
  controls.autoRotate = !opts.quieto;
  controls.autoRotateSpeed = 0.25;
  controls.addEventListener("start", () => { controls.autoRotate = false; vuelo = null; });

  scene.add(estrellasFondo(opts.movil ? 1200 : 2200, 400));
  const galaxia = nube(opts.movil ? 38000 : 90000, opts.movil);
  scene.add(galaxia, resplandor());
  const mat = galaxia.material as THREE.ShaderMaterial;

  // El Sol: un punto dorado con anillo
  const sol = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
  sol.position.copy(SOL);
  const anillo = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.37, 64), new THREE.MeshBasicMaterial({ color: 0xe3b23c, side: THREE.DoubleSide, transparent: true, opacity: 0.8 }));
  anillo.rotation.x = -Math.PI / 2;
  anillo.position.copy(SOL);
  scene.add(sol, anillo);
  requestAnimationFrame(() => opts.onListo());

  const tamano = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    mat.uniforms.escala.value = h * 0.09 * renderer.getPixelRatio();
    mat.uniforms.pr.value = renderer.getPixelRatio();
  };
  const ro = new ResizeObserver(tamano);
  ro.observe(canvas);
  tamano();

  type Vuelo = { pDesde: THREE.Vector3; pHasta: THREE.Vector3; tDesde: THREE.Vector3; tHasta: THREE.Vector3; t: number; vel: number };
  let vuelo: Vuelo | null = null;
  const volar = (pHasta: THREE.Vector3, tHasta: THREE.Vector3, vel = 0.012) => {
    controls.autoRotate = false;
    vuelo = { pDesde: camera.position.clone(), pHasta, tDesde: controls.target.clone(), tHasta, t: 0, vel };
  };
  const v = new THREE.Vector3();
  let raf = 0, vivo = true, tiempo = 0, antes = performance.now();
  const loop = () => {
    if (!vivo) return;
    const ahora = performance.now(), dt = Math.min(0.1, (ahora - antes) / 1000);
    antes = ahora;
    tiempo += dt;
    if (vuelo) {
      // vel está pensada por cuadro a 60 por segundo; se ajusta al tiempo real
      vuelo.t = Math.min(1, vuelo.t + vuelo.vel * dt * 60);
      const k = vuelo.t < 0.5 ? 4 * vuelo.t ** 3 : 1 - Math.pow(-2 * vuelo.t + 2, 3) / 2;
      // Interpolación en escala logarítmica de la distancia: el viaje se siente natural
      const dA = vuelo.pDesde.distanceTo(vuelo.tDesde), dB = vuelo.pHasta.distanceTo(vuelo.tHasta);
      const d = Math.exp(THREE.MathUtils.lerp(Math.log(dA), Math.log(dB), k));
      controls.target.lerpVectors(vuelo.tDesde, vuelo.tHasta, k);
      const dirA = vuelo.pDesde.clone().sub(vuelo.tDesde).normalize(), dirB = vuelo.pHasta.clone().sub(vuelo.tHasta).normalize();
      camera.position.copy(controls.target).add(dirA.lerp(dirB, k).normalize().multiplyScalar(d));
      if (vuelo.t >= 1) vuelo = null;
    }
    anillo.scale.setScalar(1 + Math.sin(tiempo * 2.2) * 0.18);
    controls.update();
    renderer.render(scene, camera);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const out: Record<string, Punto2D> = {};
    for (const [id, p] of Object.entries(PUNTOS_GALAXIA)) {
      v.copy(p).project(camera);
      out[id] = { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h, visible: v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 };
    }
    opts.onPuntos(out);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  return {
    ir(id) {
      const p = PUNTOS_GALAXIA[id], vista = VISTAS[id];
      if (!p || !vista) return;
      const fuera = p.clone().setY(0).normalize();
      if (fuera.lengthSq() < 0.01) fuera.set(0, 0, 1);
      const dir = fuera.multiplyScalar(Math.cos(Math.asin(vista.alto))).setY(vista.alto).normalize();
      const objetivo = id === "halo" ? new THREE.Vector3() : p.clone();
      volar(objetivo.clone().add(dir.multiplyScalar(vista.dist)), objetivo);
    },
    zoom(f) {
      const dir = camera.position.clone().sub(controls.target);
      const d = THREE.MathUtils.clamp(dir.length() * f, controls.minDistance, controls.maxDistance);
      volar(controls.target.clone().add(dir.setLength(d)), controls.target.clone(), 0.05);
    },
    inicio() { volar(INICIO.clone(), new THREE.Vector3()); },
    viaje() {
      // Desde fuera de la galaxia hasta el Sol
      camera.position.set(0, 180, 160);
      controls.target.set(0, 0, 0);
      const dir = SOL.clone().setY(0).normalize().setY(0.35).normalize();
      volar(SOL.clone().add(dir.multiplyScalar(2.6)), SOL.clone(), 0.0045);
    },
    destruir() {
      vivo = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mt = m.material as THREE.Material | THREE.Material[] | undefined;
        (Array.isArray(mt) ? mt : mt ? [mt] : []).forEach((x) => x.dispose());
      });
      renderer.dispose();
    },
  };
}
