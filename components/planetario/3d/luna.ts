// Luna en 3D con el mapa de color y relieve del satélite LRO de la NASA.
// Se carga solo cuando el visitante llega a la sección (import dinámico).
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { estrellasFondo, type Escena, type Punto2D } from "./comun";

// Puntos señalados: latitud y longitud selenográficas (grados, este positivo)
export const PUNTOS_LUNA: Record<string, [number, number]> = {
  apolo: [0.67, 23.47], // Mar de la Tranquilidad, sitio del Apolo 11
  tycho: [-43.31, -11.36],
  copernico: [9.62, -20.08],
  mares: [32.8, -15.6], // Mar de las Lluvias (Mare Imbrium)
  polo: [-84, 0], // Polo Sur: se marca un poco antes del polo para que se vea
  oculto: [-44.8, 176.2], // Cráter Von Kármán, Chang'e 4
};

// Misma convención que THREE.SphereGeometry (u = 0,5 es la longitud 0)
function posicion(lat: number, lon: number, r: number) {
  const phi = (0.5 + lon / 360) * Math.PI * 2;
  const theta = ((90 - lat) * Math.PI) / 180;
  return new THREE.Vector3(-Math.cos(phi) * Math.sin(theta) * r, Math.cos(theta) * r, Math.sin(phi) * Math.sin(theta) * r);
}

export function montarLuna(canvas: HTMLCanvasElement, opts: { movil: boolean; quieto: boolean; fase: number; onPuntos: (p: Record<string, Punto2D>) => void; onListo: () => void }): Escena & { luz: (hoy: boolean) => void } {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, opts.movil ? 1.75 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
  // Distancia inicial para que la Luna entera quepa también en pantallas verticales
  const aspecto = (canvas.clientWidth || 1) / (canvas.clientHeight || 1);
  const medio = Math.atan(Math.tan((19 * Math.PI) / 180) * Math.min(1, aspecto));
  const D0 = Math.max(3.1, 1.2 / Math.sin(medio));
  camera.position.set(0, 0, D0);

  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.rotateSpeed = 0.55;
  controls.minDistance = 1.35;
  controls.maxDistance = Math.max(6, D0 + 1.5);
  controls.autoRotate = !opts.quieto;
  controls.autoRotateSpeed = 0.35;
  controls.addEventListener("start", () => { controls.autoRotate = false; });

  scene.add(estrellasFondo(opts.movil ? 1400 : 2600, 60));

  const loader = new THREE.TextureLoader();
  const color = loader.load(opts.movil ? "/planetario/3d/luna-2k.webp" : "/planetario/3d/luna-4k.webp", () => opts.onListo());
  color.colorSpace = THREE.SRGBColorSpace;
  color.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const relieve = loader.load("/planetario/3d/luna-relieve.webp");

  const seg = opts.movil ? [128, 64] : [192, 96];
  const luna = new THREE.Mesh(
    new THREE.SphereGeometry(1, seg[0], seg[1]),
    new THREE.MeshStandardMaterial({ map: color, bumpMap: relieve, bumpScale: 3.2, roughness: 1, metalness: 0 }),
  );
  luna.rotation.y = -Math.PI / 2; // la longitud 0 mira hacia la cámara
  scene.add(luna);

  // Luz: «completa» acompaña a la cámara; «de esta noche» viene de donde está el Sol según la fase
  const ambiente = new THREE.AmbientLight(0xffffff, 0.35);
  const sol = new THREE.DirectionalLight(0xffffff, 2.6);
  scene.add(ambiente, sol, sol.target);
  let modoHoy = false;
  const faseRad = (opts.fase * Math.PI) / 180;
  const luz = (hoy: boolean) => { modoHoy = hoy; ambiente.intensity = hoy ? 0.04 : 0.35; };

  // Marcadores (posiciones en la superficie, ligeramente por encima)
  const marcas = Object.entries(PUNTOS_LUNA).map(([id, [lat, lon]]) => {
    const o = new THREE.Object3D();
    o.position.copy(posicion(lat, lon, 1.005));
    luna.add(o);
    return [id, o] as const;
  });

  const v = new THREE.Vector3(), n = new THREE.Vector3(), cam = new THREE.Vector3();
  let vuelo: { desde: THREE.Vector3; hasta: THREE.Vector3; t: number } | null = null;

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

  let raf = 0, vivo = true, antes = performance.now();
  const loop = () => {
    if (!vivo) return;
    const ahora = performance.now(), dt = Math.min(0.1, (ahora - antes) / 1000);
    antes = ahora;
    if (vuelo) {
      vuelo.t = Math.min(1, vuelo.t + dt * 1.1);
      const k = 1 - Math.pow(1 - vuelo.t, 3);
      camera.position.copy(vuelo.desde).lerp(vuelo.hasta, k).setLength(THREE.MathUtils.lerp(vuelo.desde.length(), vuelo.hasta.length(), k));
      if (vuelo.t >= 1) vuelo = null;
    }
    controls.update();
    // El Sol: en modo «completa» sale de detrás de la cámara; en «hoy» según la fase real
    if (modoHoy) sol.position.set(Math.sin(faseRad) * 10, 0, -Math.cos(faseRad) * 10).applyQuaternion(camera.quaternion);
    else sol.position.copy(camera.position).multiplyScalar(4).add(new THREE.Vector3(2, 2, 0).applyQuaternion(camera.quaternion));
    renderer.render(scene, camera);

    // Proyección de los marcadores a la pantalla (solo los de la cara visible)
    const w = canvas.clientWidth, h = canvas.clientHeight;
    cam.copy(camera.position).normalize();
    const out: Record<string, Punto2D> = {};
    for (const [id, o] of marcas) {
      o.getWorldPosition(v);
      n.copy(v).normalize();
      const frente = n.dot(cam);
      v.project(camera);
      out[id] = { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h, visible: frente > 0.18 };
    }
    opts.onPuntos(out);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  return {
    ir(id) {
      const m = marcas.find(([k]) => k === id);
      if (!m) return;
      controls.autoRotate = false;
      m[1].getWorldPosition(v);
      vuelo = { desde: camera.position.clone(), hasta: v.clone().normalize().multiplyScalar(Math.min(D0 * 0.68, 3)), t: 0 };
    },
    zoom(f) {
      controls.autoRotate = false;
      const d = THREE.MathUtils.clamp(camera.position.length() * f, controls.minDistance, controls.maxDistance);
      vuelo = { desde: camera.position.clone(), hasta: camera.position.clone().setLength(d), t: 0.4 };
    },
    inicio() {
      vuelo = { desde: camera.position.clone(), hasta: new THREE.Vector3(0, 0.001, D0), t: 0 };
    },
    luz,
    destruir() {
      vivo = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose());
      });
      color.dispose();
      relieve.dispose();
      renderer.dispose();
    },
  };
}
