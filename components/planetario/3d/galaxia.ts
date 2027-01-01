// Vía Láctea en 3D con la ilustración de la NASA (NASA/JPL-Caltech/R. Hurt, PIA10748),
// girada como en la versión con nombres de la NASA (PIA19341). Sobre el disco: el bulbo del centro,
// el halo con cúmulos globulares y las estrellas de fondo, para que tenga volumen al girarla.
// Escala: 1 unidad = 1.000 años luz (la imagen mide unos 120.000 años luz de lado).
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { estrellasFondo, texturaDisco, type Escena, type Punto2D } from "./comun";

const LADO = 120;
const px = (x: number, y: number) => new THREE.Vector3((x / 900 - 0.5) * LADO, 0, (y / 900 - 0.5) * LADO);
const SOL = px(285, 460);

export const PUNTOS_GALAXIA: Record<string, THREE.Vector3> = {
  centro: new THREE.Vector3(0, 0, 0),
  aqui: SOL,
  perseo: px(420, 300),
  escudo: px(560, 605),
  halo: new THREE.Vector3(-16, 30, -24),
};

function gauss() {
  let u = 0, v = 0;
  while (!u) u = Math.random();
  while (!v) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

// Puntos que dan volumen: bulbo, halo y cúmulos globulares
function volumen(movil: boolean) {
  const pos: number[] = [], col: number[] = [];
  const c = new THREE.Color();
  const amarillo = new THREE.Color("#ffe2b0"), blanco = new THREE.Color("#f2f4ff");
  for (let i = 0; i < (movil ? 2500 : 5000); i++) {
    // Bulbo: la barra inclinada como en la imagen
    const p = new THREE.Vector3(gauss() * 6.5, gauss() * 1.6, gauss() * 2.6).applyAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 4.2);
    pos.push(p.x, p.y, p.z);
    c.copy(amarillo).lerp(blanco, Math.random() * 0.4).multiplyScalar(0.55);
    col.push(c.r, c.g, c.b);
  }
  for (let i = 0; i < (movil ? 900 : 1800); i++) {
    const r = 20 + Math.random() * 50, u = Math.random() * 2 - 1, t = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    pos.push(s * Math.cos(t) * r, u * r * 0.75, s * Math.sin(t) * r);
    c.copy(amarillo).multiplyScalar(0.35);
    col.push(c.r, c.g, c.b);
  }
  for (let k = 0; k < 150; k++) {
    const r = 10 + Math.random() * 48, u = Math.random() * 2 - 1, t = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    const cx = s * Math.cos(t) * r, cy = u * r * 0.8, cz = s * Math.sin(t) * r;
    for (let j = 0; j < 10; j++) {
      pos.push(cx + gauss() * 0.25, cy + gauss() * 0.25, cz + gauss() * 0.25);
      c.copy(amarillo).multiplyScalar(0.9);
      col.push(c.r, c.g, c.b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  return new THREE.Points(geo, new THREE.PointsMaterial({
    size: 0.4, map: texturaDisco(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
}

function brillo(color: string, escala: number, opacidad: number) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, color);
  r.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: opacidad }));
  s.scale.set(escala, escala, 1);
  return s;
}

const VISTAS: Record<string, { dist: number; alto: number }> = {
  centro: { dist: 34, alto: 0.75 }, aqui: { dist: 34, alto: 0.85 }, perseo: { dist: 34, alto: 0.8 }, escudo: { dist: 34, alto: 0.8 }, halo: { dist: 150, alto: 0.2 },
};

export function montarGalaxia(canvas: HTMLCanvasElement, opts: { movil: boolean; quieto: boolean; onPuntos: (p: Record<string, Punto2D>) => void; onListo: () => void }): Escena & { viaje: () => number } {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  // Fondo propio y opaco: la mezcla aditiva no deja huecos en el lienzo
  renderer.setClearColor(0x070d22);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, opts.movil ? 1.75 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 2000);
  const aspecto = (canvas.clientWidth || 1) / (canvas.clientHeight || 1);
  const INICIO = new THREE.Vector3(0, 105, 62).multiplyScalar(aspecto < 1 ? 1.45 : 1);
  camera.position.copy(INICIO);

  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.rotateSpeed = 0.5;
  controls.minDistance = 8;
  controls.maxDistance = 320;
  controls.autoRotate = !opts.quieto;
  controls.autoRotateSpeed = 0.2;
  controls.addEventListener("start", () => { controls.autoRotate = false; vuelo = null; });

  scene.add(estrellasFondo(opts.movil ? 1200 : 2200, 600));

  // El disco: la imagen de la NASA, con mezcla aditiva para que el fondo negro desaparezca
  const tex = new THREE.TextureLoader().load(opts.movil ? "/planetario/3d/via-lactea-1k.webp" : "/planetario/3d/via-lactea-2k.webp", () => opts.onListo());
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const plano = new THREE.PlaneGeometry(LADO, LADO);
  const disco = new THREE.Mesh(plano, new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  disco.rotation.x = -Math.PI / 2;
  // Una copia tenue arriba y otra abajo dan el grosor del disco al verla de lado
  const capas = [0.5, -0.5].map((y) => {
    const m = new THREE.Mesh(plano, new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2;
    m.position.y = y;
    return m;
  });
  scene.add(disco, ...capas, volumen(opts.movil), brillo("rgba(255,225,170,0.5)", 26, 0.55));

  // El Sol: punto dorado con anillo que late
  const sol = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
  sol.position.copy(SOL);
  const anillo = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.05, 64), new THREE.MeshBasicMaterial({ color: 0xe3b23c, side: THREE.DoubleSide, transparent: true, opacity: 0.9, depthWrite: false }));
  anillo.rotation.x = -Math.PI / 2;
  anillo.position.copy(SOL).setY(0.05);
  const resplandor = brillo("rgba(255,210,110,0.9)", 4, 1);
  resplandor.position.copy(SOL);
  scene.add(sol, anillo, resplandor);

  const tamano = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(tamano);
  ro.observe(canvas);
  tamano();

  type Vuelo = { pDesde: THREE.Vector3; pHasta: THREE.Vector3; tDesde: THREE.Vector3; tHasta: THREE.Vector3; t: number; dur: number };
  let vuelo: Vuelo | null = null;
  const volar = (pHasta: THREE.Vector3, tHasta: THREE.Vector3, dur = 1.6) => {
    controls.autoRotate = false;
    vuelo = { pDesde: camera.position.clone(), pHasta, tDesde: controls.target.clone(), tHasta, t: 0, dur: opts.quieto ? 0.01 : dur };
  };
  const v = new THREE.Vector3();
  let raf = 0, vivo = true, tiempo = 0, antes = performance.now();
  const loop = () => {
    if (!vivo) return;
    const ahora = performance.now(), dt = Math.min(0.1, (ahora - antes) / 1000);
    antes = ahora;
    tiempo += dt;
    if (vuelo) {
      vuelo.t = Math.min(1, vuelo.t + dt / vuelo.dur);
      const k = vuelo.t < 0.5 ? 4 * vuelo.t ** 3 : 1 - Math.pow(-2 * vuelo.t + 2, 3) / 2;
      // La distancia cambia en escala logarítmica: el viaje se siente natural
      const dA = vuelo.pDesde.distanceTo(vuelo.tDesde), dB = vuelo.pHasta.distanceTo(vuelo.tHasta);
      const d = Math.exp(THREE.MathUtils.lerp(Math.log(dA), Math.log(dB), k));
      controls.target.lerpVectors(vuelo.tDesde, vuelo.tHasta, k);
      const dirA = vuelo.pDesde.clone().sub(vuelo.tDesde).normalize(), dirB = vuelo.pHasta.clone().sub(vuelo.tHasta).normalize();
      camera.position.copy(controls.target).add(dirA.lerp(dirB, k).normalize().multiplyScalar(d));
      if (vuelo.t >= 1) vuelo = null;
    }
    anillo.scale.setScalar(1 + Math.sin(tiempo * 2.4) * 0.2);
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
      const fuera = p.clone().setY(0);
      if (fuera.lengthSq() < 0.01) fuera.set(0, 0, 1);
      fuera.normalize();
      const dir = fuera.multiplyScalar(Math.sqrt(1 - vista.alto ** 2)).setY(vista.alto).normalize();
      const objetivo = id === "halo" ? new THREE.Vector3() : p.clone();
      volar(objetivo.clone().add(dir.multiplyScalar(vista.dist)), objetivo);
    },
    zoom(f) {
      const dir = camera.position.clone().sub(controls.target);
      const d = THREE.MathUtils.clamp(dir.length() * f, controls.minDistance, controls.maxDistance);
      volar(controls.target.clone().add(dir.setLength(d)), controls.target.clone(), 0.35);
    },
    inicio() { volar(INICIO.clone(), new THREE.Vector3()); },
    /** Desde fuera de la galaxia hasta el Sol. Devuelve cuánto dura, en milisegundos. */
    viaje() {
      camera.position.set(0, 230, 190);
      controls.target.set(0, 0, 0);
      const dir = SOL.clone().setY(0).normalize().setY(0.9).normalize();
      volar(SOL.clone().add(dir.multiplyScalar(38)), SOL.clone(), 5);
      return opts.quieto ? 0 : 5000;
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
      tex.dispose();
      renderer.dispose();
    },
  };
}
