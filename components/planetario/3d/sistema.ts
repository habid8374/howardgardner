// Sistema solar en 3D: el Sol y los ocho planetas en la posición real de hoy alrededor del Sol
// (calculada con astronomy-engine). Tamaños y distancias no están a escala: a escala real los planetas
// serían puntos invisibles. Texturas: Solar System Scope (CC BY 4.0), basadas en datos de la NASA.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { estrellasFondo, type Escena, type Punto2D } from "./comun";

type Astro = { tex: string; radio: number; au: number; inclina?: number; giro: number };
export const ASTROS: Record<string, Astro> = {
  sol: { tex: "sun", radio: 3.2, au: 0, giro: 0.05 },
  mercurio: { tex: "mercury", radio: 0.38, au: 0.387, giro: 0.1 },
  venus: { tex: "venus", radio: 0.62, au: 0.723, inclina: 177, giro: -0.05 },
  tierra: { tex: "earth", radio: 0.66, au: 1, inclina: 23.4, giro: 0.5 },
  marte: { tex: "mars", radio: 0.48, au: 1.524, inclina: 25, giro: 0.48 },
  jupiter: { tex: "jupiter", radio: 1.75, au: 5.203, inclina: 3, giro: 1.1 },
  saturno: { tex: "saturn", radio: 1.45, au: 9.537, inclina: 26.7, giro: 1 },
  urano: { tex: "uranus", radio: 1.0, au: 19.19, inclina: 98, giro: 0.7 },
  neptuno: { tex: "neptune", radio: 0.98, au: 30.07, inclina: 28, giro: 0.72 },
};
// Distancia en la escena: comprimida con raíz cuadrada para que todos quepan
const orbita = (au: number) => (au ? 6 + 7.6 * Math.sqrt(au) : 0);

function brillo(escala: number) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,210,120,0.75)");
  r.addColorStop(0.35, "rgba(255,160,60,0.25)");
  r.addColorStop(1, "rgba(255,140,40,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  s.scale.set(escala, escala, 1);
  return s;
}

export function montarSistema(canvas: HTMLCanvasElement, opts: { movil: boolean; quieto: boolean; angulos: Record<string, number>; onPuntos: (p: Record<string, Punto2D>) => void; onListo: () => void }): Escena {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  // Fondo propio y opaco: la mezcla aditiva no deja huecos en el lienzo
  renderer.setClearColor(0x070d22);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, opts.movil ? 1.75 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 2000);
  const aspecto = (canvas.clientWidth || 1) / (canvas.clientHeight || 1);
  // En celular vertical la vista se aleja para que quepa hasta Neptuno
  const INICIO = new THREE.Vector3(0, 52, 78).multiplyScalar(aspecto < 0.8 ? 1.75 : aspecto < 1.2 ? 1.25 : 1);
  camera.position.copy(INICIO);

  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.rotateSpeed = 0.5;
  controls.minDistance = 2;
  controls.maxDistance = 260;
  controls.autoRotate = !opts.quieto;
  controls.autoRotateSpeed = 0.25;
  controls.addEventListener("start", () => { controls.autoRotate = false; vuelo = null; });

  scene.add(estrellasFondo(opts.movil ? 1400 : 2600, 700));
  scene.add(new THREE.AmbientLight(0xffffff, 0.12));
  scene.add(new THREE.PointLight(0xfff1dc, 3, 0, 0));

  const loader = new THREE.TextureLoader();
  let pendientes = Object.keys(ASTROS).length + 1;
  const listo = () => { if (--pendientes === 0) opts.onListo(); };
  const texturas: THREE.Texture[] = [];
  const cargar = (url: string) => {
    const t = loader.load(url, listo, undefined, listo);
    t.colorSpace = THREE.SRGBColorSpace;
    texturas.push(t);
    return t;
  };

  const cuerpos: Record<string, THREE.Mesh> = {};
  const seg = opts.movil ? 48 : 64;
  for (const [id, a] of Object.entries(ASTROS)) {
    const mat = id === "sol"
      ? new THREE.MeshBasicMaterial({ map: cargar(`/planetario/3d/ss/${a.tex}.webp`) })
      : new THREE.MeshStandardMaterial({ map: cargar(`/planetario/3d/ss/${a.tex}.webp`), roughness: 1, metalness: 0 });
    const m = new THREE.Mesh(new THREE.SphereGeometry(a.radio, seg, seg / 2), mat);
    const grupo = new THREE.Group();
    grupo.rotation.z = ((a.inclina ?? 0) * Math.PI) / 180;
    grupo.add(m);
    const R = orbita(a.au);
    const ang = ((opts.angulos[id] ?? 0) * Math.PI) / 180;
    grupo.position.set(R * Math.cos(ang), 0, -R * Math.sin(ang));
    scene.add(grupo);
    cuerpos[id] = m;

    if (R) {
      // Órbita
      const pts = Array.from({ length: 256 }, (_, i) => {
        const t = (i / 256) * Math.PI * 2;
        return new THREE.Vector3(R * Math.cos(t), 0, R * Math.sin(t));
      });
      scene.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color: id === "tierra" ? 0x8fb4ff : 0xffffff, transparent: true, opacity: id === "tierra" ? 0.45 : 0.16 })));
    }
    if (id === "saturno") {
      // Anillos: la textura va de adentro hacia afuera
      const interior = a.radio * 1.25, exterior = a.radio * 2.35;
      const geo = new THREE.RingGeometry(interior, exterior, 128, 1);
      const p = geo.attributes.position, uv = geo.attributes.uv, v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        uv.setXY(i, (v.length() - interior) / (exterior - interior), 0.5);
      }
      const anillo = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: cargar("/planetario/3d/ss/anillo.webp"), side: THREE.DoubleSide, transparent: true, opacity: 0.95, depthWrite: false }));
      anillo.rotation.x = -Math.PI / 2;
      grupo.add(anillo);
    }
  }
  listo();
  scene.add(brillo(16));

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
  const v = new THREE.Vector3(), w3 = new THREE.Vector3();
  let raf = 0, vivo = true, antes = performance.now();
  const loop = () => {
    if (!vivo) return;
    const ahora = performance.now(), dt = Math.min(0.1, (ahora - antes) / 1000);
    antes = ahora;
    if (!opts.quieto) for (const [id, m] of Object.entries(cuerpos)) m.rotation.y += dt * ASTROS[id].giro * 0.5;
    if (vuelo) {
      vuelo.t = Math.min(1, vuelo.t + dt / vuelo.dur);
      const k = vuelo.t < 0.5 ? 4 * vuelo.t ** 3 : 1 - Math.pow(-2 * vuelo.t + 2, 3) / 2;
      const dA = vuelo.pDesde.distanceTo(vuelo.tDesde), dB = vuelo.pHasta.distanceTo(vuelo.tHasta);
      const d = Math.exp(THREE.MathUtils.lerp(Math.log(dA), Math.log(dB), k));
      controls.target.lerpVectors(vuelo.tDesde, vuelo.tHasta, k);
      const dirA = vuelo.pDesde.clone().sub(vuelo.tDesde).normalize(), dirB = vuelo.pHasta.clone().sub(vuelo.tHasta).normalize();
      camera.position.copy(controls.target).add(dirA.lerp(dirB, k).normalize().multiplyScalar(d));
      if (vuelo.t >= 1) vuelo = null;
    }
    controls.update();
    renderer.render(scene, camera);
    const W = canvas.clientWidth, H = canvas.clientHeight;
    const out: Record<string, Punto2D> = {};
    for (const [id, m] of Object.entries(cuerpos)) {
      m.getWorldPosition(w3);
      v.copy(w3).project(camera);
      out[id] = { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H, visible: v.z < 1 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.02 };
    }
    opts.onPuntos(out);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  return {
    ir(id) {
      const m = cuerpos[id];
      if (!m) return;
      m.getWorldPosition(w3);
      const r = ASTROS[id].radio;
      // Se mira el planeta del lado iluminado, un poco desde arriba
      const haciaSol = w3.lengthSq() > 0.01 ? w3.clone().negate().normalize() : new THREE.Vector3(0, 0, 1);
      const dir = haciaSol.multiplyScalar(0.85).add(new THREE.Vector3(0, 0.45, 0)).add(new THREE.Vector3(-haciaSol.z, 0, haciaSol.x).multiplyScalar(0.35)).normalize();
      const dist = id === "sol" ? 16 : r * (id === "saturno" ? 7 : 5.5) * (aspecto < 0.8 ? 1.5 : 1);
      volar(w3.clone().add(dir.multiplyScalar(dist)), w3.clone());
    },
    zoom(f) {
      const dir = camera.position.clone().sub(controls.target);
      const d = THREE.MathUtils.clamp(dir.length() * f, controls.minDistance, controls.maxDistance);
      volar(controls.target.clone().add(dir.setLength(d)), controls.target.clone(), 0.35);
    },
    inicio() { volar(INICIO.clone(), new THREE.Vector3()); },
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
      texturas.forEach((t) => t.dispose());
      renderer.dispose();
    },
  };
}
