"use client";

// «Apunta tu celular al cielo»: el cielo real de Sabanalarga calculado en el navegador
// (estrellas brillantes, Luna y planetas) y dibujado en un lienzo. Se mira alrededor
// arrastrando, con las flechas del teclado o moviendo el celular. Al tocar un astro se
// abre su ficha bilingüe, con la voz del planetario cuando está disponible.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as A from "astronomy-engine";
import { Compass, Crosshair, Maximize2, Minimize2, Minus, Pause, Plus, Smartphone, Volume2, X as Cerrar } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import type { Dict } from "@/lib/dictionaries";
import { CONSTELACIONES, ESTRELLAS, SABANALARGA } from "@/lib/estrellas";

type C = Dict["planetarium"]["cielo"];
type ObjId = keyof C["objects"];

// Voces grabadas con ElevenLabs: /planetario/voz/{idioma}-{id}.mp3
// Para agregar una voz nueva: guardar los dos archivos (es y en) y sumar su id aquí
const VOCES = new Set<string>(["luna", "venus", "marte", "jupiter", "saturno", "orion", "cruz", "escorpion"]);

const PLANETAS: { id: ObjId; body: A.Body; color: string }[] = [
  { id: "venus", body: A.Body.Venus, color: "#fff6d8" },
  { id: "marte", body: A.Body.Mars, color: "#ff9a6b" },
  { id: "jupiter", body: A.Body.Jupiter, color: "#f7e2bb" },
  { id: "saturno", body: A.Body.Saturn, color: "#f3dfa6" },
];
const FICHA_CONST: ObjId[] = ["orion", "cruz", "escorpion"];
const ORDEN: ObjId[] = ["luna", "venus", "marte", "jupiter", "saturno", "orion", "cruz", "escorpion"];

const RAD = Math.PI / 180;
type V3 = [number, number, number];
const vec = (alt: number, az: number): V3 => [Math.cos(alt * RAD) * Math.sin(az * RAD), Math.cos(alt * RAD) * Math.cos(az * RAD), Math.sin(alt * RAD)];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const wrap = (a: number) => ((a % 360) + 360) % 360;

// Inicio de «esta noche» (6:00 p. m. en Colombia, UTC−5)
function baseNoche(now: Date) {
  const bog = new Date(now.getTime() - 5 * 3600e3);
  const d = new Date(Date.UTC(bog.getUTCFullYear(), bog.getUTCMonth(), bog.getUTCDate(), 18 + 5));
  if (bog.getUTCHours() < 6) d.setUTCDate(d.getUTCDate() - 1);
  return d;
}

function calcular(date: Date) {
  const obs = new A.Observer(SABANALARGA.lat, SABANALARGA.lon, 20);
  const hor = (ra: number, dec: number) => {
    const h = A.Horizon(date, obs, ra, dec, "normal");
    return { alt: h.altitude, az: h.azimuth, v: vec(h.altitude, h.azimuth) };
  };
  const body = (b: A.Body) => { const e = A.Equator(b, date, obs, true, true); return hor(e.ra, e.dec); };
  const stars = Object.entries(ESTRELLAS).map(([id, [ra, dec, mag, name]]) => ({ id, mag, name, ...hor(ra, dec) }));
  const byId = Object.fromEntries(stars.map((s) => [s.id, s]));
  const consts = Object.fromEntries(Object.entries(CONSTELACIONES).map(([id, lines]) => {
    const ids = [...new Set(lines.flat())];
    const m = ids.reduce<V3>((acc, s) => [acc[0] + byId[s].v[0], acc[1] + byId[s].v[1], acc[2] + byId[s].v[2]], [0, 0, 0]);
    const n = Math.hypot(...m);
    const v: V3 = [m[0] / n, m[1] / n, m[2] / n];
    const alt = Math.asin(v[2]) / RAD;
    return [id, { id, lines, ids, v, alt, az: wrap(Math.atan2(v[0], v[1]) / RAD) }];
  }));
  const moon = body(A.Body.Moon);
  const planets = PLANETAS.map((p) => ({ ...p, ...body(p.body), mag: A.Illumination(p.body, date).mag }));
  const sun = body(A.Body.Sun);
  return { stars, byId, consts, moon: { ...moon, phase: A.MoonPhase(date) }, planets, sun };
}
type Cielo = ReturnType<typeof calcular>;

export default function CieloInteractivo({ lang, c }: { lang: Lang; c: C }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef({ yaw: 180, pitch: 30, fov: 90 });
  // Acercamiento: el campo de visión base se divide por el zoom (1× a 6×)
  const baseFov = useRef(90);
  const zoomRef = useRef(1);
  const [zoom, setZoomState] = useState(1);
  const [full, setFull] = useState(false);
  const [sensorInfo, setSensorInfo] = useState("");
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<number | null>(null);
  const target = useRef<{ yaw: number; pitch: number } | null>(null);
  const gyroRef = useRef<{ yaw: number; pitch: number } | null>(null);
  const sky = useRef<Cielo | null>(null);
  const dirty = useRef(true);
  const drag = useRef<{ x: number; y: number; moved: number } | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);

  const [now, setNow] = useState<Date | null>(null);
  const [minutes, setMinutes] = useState<number | null>(null); // null = ahora
  const [sel, setSel] = useState<ObjId | null>(null);
  const [gyro, setGyro] = useState<"off" | "on" | "denied">("off");
  const [hasGyro, setHasGyro] = useState(false);
  const [playing, setPlaying] = useState(false);
  const selRef = useRef<ObjId | null>(null);
  useEffect(() => { selRef.current = sel; dirty.current = true; }, [sel]);

  // Reloj: se actualiza cada minuto
  useEffect(() => {
    const tick = () => setNow(new Date());
    const first = setTimeout(() => {
      tick();
      // De día se muestra el cielo de esta noche a las 8:00 p. m.
      const h = (new Date().getUTCHours() + 24 - 5) % 24;
      if (h >= 6 && h < 18) setMinutes(120);
      setHasGyro("DeviceOrientationEvent" in window && matchMedia("(pointer: coarse)").matches);
    }, 0);
    const id = setInterval(tick, 60_000);
    return () => { clearTimeout(first); clearInterval(id); };
  }, []);

  const base = useMemo(() => (now ? baseNoche(now) : null), [now]);
  const date = useMemo(() => (now && base ? (minutes === null ? now : new Date(base.getTime() + minutes * 60e3)) : null), [now, base, minutes]);

  // Posiciones del cielo para la hora elegida
  const cielo = useMemo(() => (date ? calcular(date) : null), [date]);
  const info = useMemo(() => {
    const pos: Record<string, { alt: number; az: number }> = {};
    if (!cielo) return pos;
    pos.luna = cielo.moon;
    cielo.planets.forEach((p) => (pos[p.id] = p));
    FICHA_CONST.forEach((k) => (pos[k] = cielo.consts[k]));
    return pos;
  }, [cielo]);
  useEffect(() => { sky.current = cielo; dirty.current = true; }, [cielo]);

  // Al empezar, mirar hacia el astro más alto de la lista
  const started = useRef(false);
  useEffect(() => {
    if (started.current || !Object.keys(info).length) return;
    started.current = true;
    const best = ORDEN.map((k) => [k, info[k]] as const).filter(([, p]) => p && p.alt > 12).sort((a, b) => b[1].alt - a[1].alt)[0];
    if (best) view.current = { ...view.current, yaw: best[1].az, pitch: clamp(best[1].alt - 10, 8, 60) };
    dirty.current = true;
  }, [info]);

  const dibujar = useCallback(() => {
    const cv = canvas.current, s = sky.current;
    if (!cv || !s) return;
    const ctx = cv.getContext("2d")!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = cv.clientWidth, H = cv.clientHeight;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const { yaw, pitch, fov } = view.current;
    const zf = zoomRef.current;
    const f = vec(pitch, yaw);
    const r: V3 = [Math.cos(yaw * RAD), -Math.sin(yaw * RAD), 0];
    const u: V3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    const scale = (W / 2) / (2 * Math.tan((fov * RAD) / 4));
    const cx = W / 2, cy = H / 2;
    const proj = (v: V3): [number, number] | null => {
      const d = dot(v, f);
      if (d < -0.1) return null;
      const k = 2 / (1 + d);
      return [cx + dot(v, r) * k * scale, cy - dot(v, u) * k * scale];
    };

    // Fondo según la altura del Sol: noche, crepúsculo o día
    const sunAlt = s.sun.alt;
    const night = clamp((-sunAlt - 2) / 12, 0, 1);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    const mix = (a: number[], b: number[]) => `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * night)).join(",")})`;
    g.addColorStop(0, mix([74, 124, 196], [6, 11, 28]));
    g.addColorStop(1, mix([150, 180, 220], [22, 40, 92]));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const starAlpha = clamp(night * 1.1, 0.08, 1);

    // Líneas de constelaciones
    const sel = selRef.current;
    for (const k of Object.keys(s.consts)) {
      const cst = s.consts[k];
      const on = sel === k;
      ctx.strokeStyle = on ? "rgba(227,178,60,0.95)" : `rgba(243,223,166,${0.28 * starAlpha})`;
      ctx.lineWidth = on ? 2 : 1;
      ctx.beginPath();
      for (const [a, b] of cst.lines) {
        const pa = proj(s.byId[a].v), pb = proj(s.byId[b].v);
        if (!pa || !pb) continue;
        ctx.moveTo(pa[0], pa[1]);
        ctx.lineTo(pb[0], pb[1]);
      }
      ctx.stroke();
    }

    // Estrellas
    for (const st of s.stars) {
      const p = proj(st.v);
      if (!p || p[0] < -20 || p[0] > W + 20 || p[1] < -20 || p[1] > H + 20) continue;
      const rad = clamp(3.4 - st.mag * 0.62, 0.7, 4.6) * zf ** 0.25;
      ctx.globalAlpha = starAlpha;
      if (st.mag < 1.2) {
        const gl = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], rad * 4);
        gl.addColorStop(0, "rgba(255,248,225,0.55)");
        gl.addColorStop(1, "rgba(255,248,225,0)");
        ctx.fillStyle = gl;
        ctx.fillRect(p[0] - rad * 4, p[1] - rad * 4, rad * 8, rad * 8);
      }
      ctx.fillStyle = "#fffaf0";
      ctx.beginPath();
      ctx.arc(p[0], p[1], rad, 0, Math.PI * 2);
      ctx.fill();
      if (st.name && st.mag < 1.3) {
        const [es, en] = st.name.split("|");
        ctx.fillStyle = "rgba(255,255,255,0.6)";
        ctx.font = "500 11px var(--font-manrope), system-ui, sans-serif";
        ctx.fillText(lang === "en" ? en ?? es : es, p[0] + rad + 5, p[1] + 4);
      }
    }
    ctx.globalAlpha = 1;

    // Nombres de las constelaciones con ficha
    ctx.font = "600 12px var(--font-manrope), system-ui, sans-serif";
    ctx.textAlign = "center";
    for (const k of FICHA_CONST) {
      const p = proj(s.consts[k].v);
      if (!p) continue;
      ctx.fillStyle = sel === k ? "#e3b23c" : "rgba(243,223,166,0.85)";
      ctx.fillText(c.objects[k].name.toUpperCase(), p[0], p[1] + 34);
    }

    // Planetas
    for (const pl of s.planets) {
      const p = proj(pl.v);
      if (!p) continue;
      const rad = clamp(4.2 - pl.mag * 0.5, 3, 6.5) * zf ** 0.45;
      const gl = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], rad * 5);
      gl.addColorStop(0, pl.color + "aa");
      gl.addColorStop(1, pl.color + "00");
      ctx.fillStyle = gl;
      ctx.fillRect(p[0] - rad * 5, p[1] - rad * 5, rad * 10, rad * 10);
      ctx.fillStyle = pl.color;
      ctx.beginPath();
      ctx.arc(p[0], p[1], rad, 0, Math.PI * 2);
      ctx.fill();
      if (pl.id === "saturno") {
        ctx.strokeStyle = pl.color;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(p[0], p[1], rad * 2.1, rad * 0.7, -0.35, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = sel === pl.id ? "#e3b23c" : "#ffffff";
      ctx.fillText(c.objects[pl.id].name, p[0], p[1] + rad + 16);
      if (sel === pl.id) { ctx.strokeStyle = "#e3b23c"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p[0], p[1], rad + 10, 0, Math.PI * 2); ctx.stroke(); }
    }

    // Luna con su fase
    const pm = proj(s.moon.v);
    if (pm) {
      const R = 15 * Math.min(5, zf ** 0.85);
      const gl = ctx.createRadialGradient(pm[0], pm[1], R * 0.6, pm[0], pm[1], R * 4);
      gl.addColorStop(0, `rgba(255,246,220,${0.35 * (0.4 + night * 0.6)})`);
      gl.addColorStop(1, "rgba(255,246,220,0)");
      ctx.fillStyle = gl;
      ctx.fillRect(pm[0] - R * 4, pm[1] - R * 4, R * 8, R * 8);
      ctx.fillStyle = "#2a3350";
      ctx.beginPath(); ctx.arc(pm[0], pm[1], R, 0, Math.PI * 2); ctx.fill();
      const ph = s.moon.phase; // 0 nueva, 90 cuarto creciente, 180 llena, 270 cuarto menguante
      const k = (1 - Math.cos(ph * RAD)) / 2; // fracción iluminada
      const waxing = ph < 180;
      ctx.fillStyle = "#fbf3dc";
      ctx.beginPath();
      ctx.arc(pm[0], pm[1], R, -Math.PI / 2, Math.PI / 2, !waxing);
      const ex = R * Math.abs(1 - 2 * k);
      ctx.ellipse(pm[0], pm[1], ex, R, 0, Math.PI / 2, -Math.PI / 2, k > 0.5 ? !waxing : waxing);
      ctx.fill();
      ctx.fillStyle = sel === "luna" ? "#e3b23c" : "#ffffff";
      ctx.fillText(c.objects.luna.name, pm[0], pm[1] + R + 16);
      if (sel === "luna") { ctx.strokeStyle = "#e3b23c"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(pm[0], pm[1], R + 9, 0, Math.PI * 2); ctx.stroke(); }
    }

    // Horizonte: suelo oscuro con silueta suave y puntos cardinales
    const pts: [number, number][] = [];
    for (let a = -100; a <= 100; a += 4) {
      const p = proj(vec(0, yaw + a));
      if (p) pts.push(p);
    }
    if (pts.length > 1) {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], H + 10);
      pts.forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.lineTo(pts[pts.length - 1][0], H + 10);
      ctx.closePath();
      const hg = ctx.createLinearGradient(0, Math.min(...pts.map((p) => p[1])), 0, H);
      hg.addColorStop(0, "#0b1430");
      hg.addColorStop(1, "#050a18");
      ctx.fillStyle = hg;
      ctx.fill();
      ctx.strokeStyle = "rgba(227,178,60,0.45)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    }
    ctx.font = "700 13px var(--font-mono-hud), ui-monospace, monospace";
    ([["N", 0], ["NE", 45], ["E", 90], ["SE", 135], ["S", 180], ["SO", 225], ["W", 270], ["NO", 315]] as const).forEach(([d, az]) => {
      const p = proj(vec(0, az));
      if (!p) return;
      const label = d === "N" || d === "E" || d === "S" || d === "W" ? c.dirs[d] : lang === "en" ? d.replace("O", "W") : d;
      ctx.fillStyle = d.length === 1 ? "#e3b23c" : "rgba(243,223,166,0.55)";
      ctx.fillText(label, p[0], p[1] + 22);
    });
    // Mirando hacia abajo: aviso para subir el celular
    if (pitch < -28) {
      ctx.textAlign = "center";
      ctx.font = "600 15px var(--font-manrope), system-ui, sans-serif";
      ctx.fillStyle = "rgba(243,223,166,0.85)";
      ctx.fillText(c.ground, W / 2, H / 2);
    }
    ctx.textAlign = "start";
  }, [c, lang]);

  // Bucle de dibujo: solo redibuja cuando algo cambió
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const v = view.current;
      const t = gyroRef.current ?? target.current;
      if (t) {
        let dy = wrap(t.yaw - v.yaw);
        if (dy > 180) dy -= 360;
        const dp = t.pitch - v.pitch;
        const k = gyroRef.current ? 0.35 : 0.12;
        v.yaw = wrap(v.yaw + dy * k);
        v.pitch += dp * k;
        if (!gyroRef.current && Math.abs(dy) < 0.05 && Math.abs(dp) < 0.05) target.current = null;
        dirty.current = true;
      }
      if (dirty.current) { dirty.current = false; dibujar(); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const ro = new ResizeObserver(() => {
      baseFov.current = (wrapRef.current?.clientWidth ?? 800) < 640 ? 80 : 95;
      view.current.fov = baseFov.current / zoomRef.current;
      dirty.current = true;
    });
    if (wrapRef.current) ro.observe(wrapRef.current);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [dibujar]);


  const mirar = useCallback((id: ObjId) => {
    const p = info[id];
    if (!p) return;
    const quiet = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // En celular la ficha ocupa la parte de abajo: el astro queda más arriba
    const low = (wrapRef.current?.clientWidth ?? 800) < 640 ? view.current.fov * 0.28 : 0;
    const t = { yaw: p.az, pitch: p.alt > 0 ? clamp(p.alt - low, -10, 80) : 12 - low / 2 };
    if (quiet) { view.current = { ...view.current, ...t }; dirty.current = true; } else target.current = t;
  }, [info]);

  const zoomBy = useCallback((factor: number) => {
    const z = clamp(zoomRef.current * factor, 1, 6);
    zoomRef.current = z;
    view.current.fov = baseFov.current / z;
    setZoomState(Math.round(z * 10) / 10);
    dirty.current = true;
  }, []);

  // Rueda del mouse: acerca en pantalla completa o con el gesto de pellizco del trackpad (ctrl)
  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const onWheel = (e: WheelEvent) => {
      if (!full && !e.ctrlKey) return;
      e.preventDefault();
      zoomBy(Math.exp(-e.deltaY * 0.0015));
    };
    cv.addEventListener("wheel", onWheel, { passive: false });
    return () => cv.removeEventListener("wheel", onWheel);
  }, [full, zoomBy]);

  // Pantalla completa: la del navegador cuando existe; si no (iPhone), el cielo cubre la página
  useEffect(() => {
    const onChange = () => { if (!document.fullscreenElement) setFull(false); };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);
  useEffect(() => {
    if (!full) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setFull(false); };
    window.addEventListener("keydown", onKey);
    dirty.current = true;
    return () => {
      document.documentElement.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      dirty.current = true;
    };
  }, [full]);
  const toggleFull = async () => {
    const el = wrapRef.current;
    if (full) {
      if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
      setFull(false);
      return;
    }
    setFull(true);
    if (el?.requestFullscreen) await el.requestFullscreen().catch(() => {});
  };

  const elegir = (id: ObjId | null) => {
    audio.current?.pause();
    setPlaying(false);
    setSel(id);
  };

  // Tocar el cielo: busca el astro más cercano al dedo
  const tocar = (x: number, y: number) => {
    const cv = canvas.current, s = sky.current;
    if (!cv || !s) return;
    const rect = cv.getBoundingClientRect();
    const px = x - rect.left, py = y - rect.top;
    const { yaw, pitch, fov } = view.current;
    const f = vec(pitch, yaw), r: V3 = [Math.cos(yaw * RAD), -Math.sin(yaw * RAD), 0];
    const u: V3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    const scale = (rect.width / 2) / (2 * Math.tan((fov * RAD) / 4));
    const proj = (v: V3) => { const d = dot(v, f); if (d < -0.1) return null; const k = 2 / (1 + d); return [rect.width / 2 + dot(v, r) * k * scale, rect.height / 2 - dot(v, u) * k * scale]; };
    let best: [ObjId, number] | null = null;
    const test = (id: ObjId, v: V3, lim: number) => {
      const p = proj(v);
      if (!p) return;
      const d = Math.hypot(p[0] - px, p[1] - py);
      if (d < lim && (!best || d < best[1])) best = [id, d];
    };
    test("luna", s.moon.v, 34);
    s.planets.forEach((p) => test(p.id, p.v, 30));
    FICHA_CONST.forEach((k) => {
      test(k, s.consts[k].v, 46);
      s.consts[k].ids.forEach((sid) => test(k, s.byId[sid].v, 22));
    });
    const hit = best as [ObjId, number] | null;
    elegir(hit ? hit[0] : null);
  };

  const distancia = () => {
    const [a, b] = [...pointers.current.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  const onDown = (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      // Dos dedos: pellizco para acercar o alejar
      pinch.current = distancia();
      if (drag.current) drag.current.moved = 99;
      return;
    }
    if (gyroRef.current) return;
    drag.current = { x: e.clientX, y: e.clientY, moved: 0 };
    target.current = null;
  };
  const onMove = (e: React.PointerEvent) => {
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && pinch.current) {
      const dd = distancia();
      zoomBy(dd / pinch.current);
      pinch.current = dd;
      return;
    }
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    d.x = e.clientX; d.y = e.clientY; d.moved += Math.abs(dx) + Math.abs(dy);
    const w = canvas.current?.clientWidth || 800;
    const k = view.current.fov / w;
    view.current.yaw = wrap(view.current.yaw - dx * k);
    view.current.pitch = clamp(view.current.pitch + dy * k, -10, 89);
    dirty.current = true;
  };
  const onUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (pointers.current.size === 1) { drag.current = null; return; }
    const d = drag.current;
    drag.current = null;
    if (d && d.moved < 8) tocar(e.clientX, e.clientY);
  };
  const onKey = (e: React.KeyboardEvent) => {
    const step = 6;
    const v = view.current;
    if (e.key === "ArrowLeft") v.yaw = wrap(v.yaw - step);
    else if (e.key === "ArrowRight") v.yaw = wrap(v.yaw + step);
    else if (e.key === "ArrowUp") v.pitch = clamp(v.pitch + step, -10, 89);
    else if (e.key === "ArrowDown") v.pitch = clamp(v.pitch - step, -10, 89);
    else if (e.key === "+" || e.key === "=") zoomBy(1.25);
    else if (e.key === "-") zoomBy(0.8);
    else return;
    e.preventDefault();
    dirty.current = true;
  };

  // Movimiento del celular. Se calcula hacia dónde apunta la cámara de atrás con la rotación
  // completa del teléfono (no ángulo por ángulo, que salta al pasar por la vertical).
  // En Android se usa el sensor de orientación de Chrome (más estable); si no existe, los
  // eventos del navegador. Las lecturas sueltas que se salen de lo normal se descartan
  // y el movimiento se suaviza.
  useEffect(() => {
    if (gyro !== "on") { gyroRef.current = null; return; }
    let smooth: V3 | null = null;
    let raro = 0;
    let offset: number | null = null; // iPhone: corrige el norte con la brújula
    const debug = new URLSearchParams(location.search).has("sensor");
    // Gravedad: dice sin confusión si la cámara de atrás apunta arriba o abajo
    let grav: V3 | null = null;
    const onMotion = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity;
      if (!a || a.x == null || a.y == null || a.z == null) return;
      const m = Math.hypot(a.x, a.y, a.z);
      if (m < 4 || m > 16) return; // sacudón: se ignora
      const g: V3 = [a.x / m, a.y / m, a.z / m];
      // Cada celular puede medir la gravedad con el signo al revés. Con el celular derecho
      // (como se sostiene para mirar) la medida en el eje largo es positiva si el signo es
      // el estándar: así se detecta solo, sin suponer la marca del equipo.
      if (Math.abs(g[1]) > 0.45) ejeLargo = ejeLargo * 0.97 + Math.sign(g[1]) * 0.03 * 10;
      grav = grav ? [grav[0] * 0.85 + g[0] * 0.15, grav[1] * 0.85 + g[1] * 0.15, grav[2] * 0.85 + g[2] * 0.15] : g;
    };
    window.addEventListener("devicemotion", onMotion);
    let volteadas = 0;
    let ejeLargo = 0;
    const ios = typeof (DeviceMotionEvent as unknown as { requestPermission?: unknown }).requestPermission === "function";

    const aplicar = (d: V3, fuente: string) => {
      const n0 = Math.hypot(...d);
      if (!isFinite(n0) || n0 < 0.5) return;
      d = [d[0] / n0, d[1] / n0, d[2] / n0];
      if (grav) {
        // Altura real de la cámara de atrás según la gravedad (iOS mide la gravedad al revés)
        const gz = grav[2] / (Math.hypot(...grav) || 1);
        const signo = ejeLargo !== 0 ? Math.sign(ejeLargo) : ios ? -1 : 1;
        const altG = Math.asin(clamp(-signo * gz, -1, 1));
        // Algunos celulares entregan a ratos la dirección contraria: se endereza
        if (Math.abs(altG) > 0.1 && Math.sign(d[2]) !== Math.sign(altG)) { d = [-d[0], -d[1], -d[2]]; volteadas++; }
        const h = Math.hypot(d[0], d[1]);
        if (h > 0.05) d = [(d[0] / h) * Math.cos(altG), (d[1] / h) * Math.cos(altG), Math.sin(altG)];
      }
      if (smooth) {
        const ang = Math.acos(clamp(dot(d, smooth), -1, 1)) / RAD;
        // Un salto grande en una sola lectura es ruido del sensor; si se repite, es real
        if (ang > 28 && raro < 5) { raro++; return; }
        raro = 0;
        const k = clamp(ang / 25, 0.06, 0.5);
        smooth = [smooth[0] + (d[0] - smooth[0]) * k, smooth[1] + (d[1] - smooth[1]) * k, smooth[2] + (d[2] - smooth[2]) * k];
        const n = Math.hypot(...smooth) || 1;
        smooth = [smooth[0] / n, smooth[1] / n, smooth[2] / n];
      } else smooth = d;
      const v = smooth;
      const alt = Math.asin(clamp(v[2], -1, 1)) / RAD;
      const prev = gyroRef.current;
      // Mirando casi al cénit el rumbo no está definido: se conserva el anterior
      const az = Math.hypot(v[0], v[1]) < 0.06 && prev ? prev.yaw : wrap(Math.atan2(v[0], v[1]) / RAD);
      gyroRef.current = { yaw: az, pitch: clamp(alt, -88, 89) };
      if (debug) setSensorInfo(`${fuente} · rumbo ${az.toFixed(0)}° · altura ${alt.toFixed(0)}° · descartadas ${raro} · enderezadas ${volteadas} · gravedad ${grav ? (ejeLargo >= 0 ? "normal" : "invertida") : "no"}`);
    };

    // Eventos del navegador (iPhone y respaldo)
    const handler = (e: DeviceOrientationEvent & { webkitCompassHeading?: number }) => {
      if (e.alpha == null || e.beta == null || e.gamma == null) return;
      let alpha = e.alpha;
      if (typeof e.webkitCompassHeading === "number" && e.webkitCompassHeading >= 0) {
        let off = wrap(360 - e.webkitCompassHeading - e.alpha);
        if (offset !== null) { let dd = off - offset; if (dd > 180) dd -= 360; if (dd < -180) dd += 360; off = wrap(offset + dd * 0.05); }
        offset = off;
        alpha = e.alpha + offset;
      }
      const A = alpha * RAD, B = e.beta * RAD, G = e.gamma * RAD;
      const cA = Math.cos(A), sA = Math.sin(A), cB = Math.cos(B), sB = Math.sin(B), cG = Math.cos(G), sG = Math.sin(G);
      aplicar([-(cA * sG + sA * sB * cG), -(sA * sG - cA * sB * cG), -cB * cG], "eventos");
    };
    const ev = "ondeviceorientationabsolute" in window ? "deviceorientationabsolute" : "deviceorientation";
    let usandoEventos = false;
    const usarEventos = () => {
      if (usandoEventos) return;
      usandoEventos = true;
      window.addEventListener(ev, handler as EventListener);
    };

    // Sensor de orientación (Chrome en Android): entrega la rotación sin ángulos intermedios
    type Sensor = EventTarget & { quaternion?: number[]; start: () => void; stop: () => void };
    const Ctor = (window as unknown as { AbsoluteOrientationSensor?: new (o: object) => Sensor }).AbsoluteOrientationSensor;
    let sensor: Sensor | null = null;
    let llego = false;
    let espera = 0;
    if (Ctor) {
      try {
        sensor = new Ctor({ frequency: 60, referenceFrame: "device" });
        sensor.addEventListener("reading", () => {
          const q = sensor?.quaternion;
          if (!q) return;
          llego = true;
          const [x, y, z, w] = q;
          aplicar([-2 * (x * z + w * y), -2 * (y * z - w * x), -(1 - 2 * (x * x + y * y))], "sensor");
        });
        sensor.addEventListener("error", () => { sensor?.stop(); sensor = null; usarEventos(); });
        sensor.start();
        espera = window.setTimeout(() => { if (!llego) { sensor?.stop(); sensor = null; usarEventos(); } }, 1200);
      } catch { sensor = null; usarEventos(); }
    } else usarEventos();

    return () => {
      clearTimeout(espera);
      window.removeEventListener("devicemotion", onMotion);
      sensor?.stop();
      window.removeEventListener(ev, handler as EventListener);
      gyroRef.current = null;
    };
  }, [gyro]);

  const toggleGyro = async () => {
    if (gyro === "on") return setGyro("off");
    const D = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
    try {
      if (typeof D.requestPermission === "function" && (await D.requestPermission()) !== "granted") return setGyro("denied");
      const M = DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> };
      if (typeof M.requestPermission === "function") await M.requestPermission().catch(() => "denied");
      setGyro("on");
    } catch {
      setGyro("denied");
    }
  };

  const escuchar = () => {
    if (!sel) return;
    if (playing) { audio.current?.pause(); setPlaying(false); return; }
    audio.current?.pause();
    const a = new Audio(`/planetario/voz/${lang}-${sel}.mp3`);
    a.onended = () => setPlaying(false);
    audio.current = a;
    a.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  };

  const loc = lang === "es" ? "es-CO" : "en-US";
  const hora = date ? new Intl.DateTimeFormat(loc, { hour: "numeric", minute: "2-digit", timeZone: "America/Bogota" }).format(date) : "";
  const rumbo = (az: number) => {
    const es = ["norte", "noreste", "este", "sureste", "sur", "suroeste", "oeste", "noroeste"];
    const en = ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"];
    return (lang === "es" ? es : en)[Math.round(wrap(az) / 45) % 8];
  };
  const estado = (id: ObjId) => {
    const p = info[id];
    if (!p) return "";
    if (p.alt <= 0) return c.below;
    return lang === "es" ? `${c.visible} al ${rumbo(p.az)}, ${Math.round(p.alt)}° de altura` : `${c.visible} to the ${rumbo(p.az)}, ${Math.round(p.alt)}° up`;
  };
  const o = sel ? c.objects[sel] : null;

  return (
    <section id="cielo" className="section bg-ink text-white">
      <div className="wrap">
        <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:items-end">
          <div>
            <p className="eyebrow text-gold">{c.eyebrow}</p>
            <h2 className="h-section mt-5 max-w-2xl">{c.title}</h2>
          </div>
          <p className="lead max-w-xl text-white/75">{c.lead}</p>
        </div>

        <div ref={wrapRef} className={full
          ? "fixed inset-0 z-[100] h-[100dvh] w-full overflow-hidden bg-ink"
          : "relative mt-10 h-[64svh] min-h-[380px] overflow-hidden rounded-[28px] ring-1 ring-white/10 lg:h-[min(76svh,720px)]"}>
          <canvas ref={canvas} role="img" aria-label={c.canvas} tabIndex={0} onKeyDown={onKey}
            onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={(e) => { pointers.current.delete(e.pointerId); pinch.current = null; drag.current = null; }}
            className="h-full w-full cursor-grab touch-none outline-none focus-visible:ring-2 focus-visible:ring-gold active:cursor-grabbing" />

          {/* Controles */}
          <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-start justify-between gap-2 p-3 lg:p-4">
            <p className="pointer-events-auto hidden items-center gap-2 rounded-full bg-ink/70 px-3 py-1.5 sm:flex text-xs font-semibold text-white/80 ring-1 ring-white/15 backdrop-blur-md">
              <Compass size={14} aria-hidden className="text-gold" /> {c.hint}
            </p>
            <div className="pointer-events-auto ml-auto flex items-center gap-2">
            {hasGyro && (
              <button type="button" onClick={toggleGyro} aria-pressed={gyro === "on"}
                className={`pointer-events-auto flex min-h-10 items-center gap-2 rounded-full px-4 text-xs font-bold ring-1 backdrop-blur-md ${gyro === "on" ? "bg-gold text-ink ring-gold" : "bg-ink/70 text-white ring-white/20"}`}>
                <Smartphone size={15} aria-hidden /> {gyro === "on" ? c.gyroOff : c.gyro}
              </button>
            )}
              <button type="button" onClick={toggleFull} aria-pressed={full} aria-label={full ? c.exitFull : c.full} title={full ? c.exitFull : c.full}
                className="grid h-10 w-10 place-items-center rounded-full bg-ink/70 text-white ring-1 ring-white/20 backdrop-blur-md hover:ring-gold">
                {full ? <Minimize2 size={17} aria-hidden /> : <Maximize2 size={17} aria-hidden />}
              </button>
            </div>
          </div>

          {/* Acercar y alejar */}
          <div className="absolute right-3 top-1/2 flex -translate-y-1/2 flex-col items-center gap-1 rounded-full bg-ink/70 p-1 ring-1 ring-white/15 backdrop-blur-md lg:right-4">
            <button type="button" onClick={() => zoomBy(1.4)} disabled={zoom >= 6} aria-label={c.zoomIn} title={c.zoomIn}
              className="grid h-10 w-10 place-items-center rounded-full text-white hover:bg-white/10 disabled:opacity-35"><Plus size={18} aria-hidden /></button>
            <span className="font-[family-name:var(--font-mono-hud)] text-[0.65rem] text-gold" aria-live="polite">{zoom.toFixed(1).replace(".0", "")}×</span>
            <button type="button" onClick={() => zoomBy(1 / 1.4)} disabled={zoom <= 1} aria-label={c.zoomOut} title={c.zoomOut}
              className="grid h-10 w-10 place-items-center rounded-full text-white hover:bg-white/10 disabled:opacity-35"><Minus size={18} aria-hidden /></button>
          </div>
          {sensorInfo && gyro === "on" && <p className="absolute inset-x-3 bottom-3 rounded-lg bg-black/70 p-2 font-mono text-[11px] text-white">{sensorInfo}</p>}
          {gyro === "denied" && <p role="status" className="absolute inset-x-3 top-16 rounded-xl bg-ink/85 p-3 text-sm text-white/85 ring-1 ring-white/15">{c.gyroDenied}</p>}

          {/* Ficha del astro elegido */}
          {o && sel && (
            <div className="absolute inset-x-3 bottom-3 rounded-[20px] bg-ink/85 p-4 ring-1 ring-white/15 backdrop-blur-md sm:left-4 sm:right-auto sm:bottom-4 sm:w-[360px] lg:p-5" role="dialog" aria-label={o.name}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-[family-name:var(--font-mono-hud)] text-[0.68rem] uppercase tracking-[0.16em] text-gold">{estado(sel)}</p>
                  <h3 className="mt-1 font-[family-name:var(--font-display)] text-[1.5rem] leading-tight">
                    {o.name} <span className="italic text-gold-soft">· {o.other}</span>
                  </h3>
                </div>
                <button type="button" onClick={() => elegir(null)} aria-label={c.close} className="-mr-1 -mt-1 grid h-10 w-10 flex-none place-items-center rounded-full text-white/70 hover:text-white">
                  <Cerrar size={18} aria-hidden />
                </button>
              </div>
              <p className="mt-2 text-[0.92rem] leading-relaxed text-white/80">{o.text}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {VOCES.has(sel) && (
                  <button type="button" onClick={escuchar} className="flex min-h-10 items-center gap-2 rounded-full bg-gold px-4 text-sm font-bold text-ink">
                    {playing ? <Pause size={16} aria-hidden /> : <Volume2 size={16} aria-hidden />} {playing ? c.stop : c.listen}
                  </button>
                )}
                <button type="button" onClick={() => mirar(sel)} className="flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-bold text-white ring-1 ring-white/25">
                  <Crosshair size={16} aria-hidden /> {c.center}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Hora y lista de astros */}
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:items-start">
          <div className="rounded-[22px] bg-white/5 p-5 ring-1 ring-white/10">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="cielo-hora" className="text-sm font-semibold text-white/80">{c.tonight}: <strong className="text-gold">{hora}</strong></label>
              <button type="button" onClick={() => setMinutes(null)} aria-pressed={minutes === null}
                className={`min-h-9 rounded-full px-4 text-xs font-bold ring-1 ${minutes === null ? "bg-gold text-ink ring-gold" : "text-white ring-white/25"}`}>{c.now}</button>
            </div>
            <input id="cielo-hora" type="range" min={0} max={660} step={15} value={minutes ?? (now && base ? clamp(Math.round((now.getTime() - base.getTime()) / 60e3), 0, 660) : 120)}
              onChange={(e) => setMinutes(Number(e.target.value))} className="mt-4 w-full accent-[var(--gold)]" />
            <div className="mt-1 flex justify-between font-[family-name:var(--font-mono-hud)] text-[0.65rem] text-white/50"><span>6:00 p. m.</span><span>12:00 a. m.</span><span>5:00 a. m.</span></div>
            <p className="mt-4 text-xs leading-relaxed text-white/55">{c.note}</p>
          </div>
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-gold">{c.list}</p>
            <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[...ORDEN].sort((a, b) => Number((info[b]?.alt ?? -1) > 0) - Number((info[a]?.alt ?? -1) > 0)).map((id) => {
                const up = (info[id]?.alt ?? -1) > 0;
                return (
                  <li key={id}>
                    <button type="button" onClick={() => { elegir(id); mirar(id); }} aria-pressed={sel === id}
                      className={`w-full rounded-2xl p-3 text-left ring-1 transition-colors ${sel === id ? "bg-gold/15 ring-gold" : "bg-white/5 ring-white/10 hover:ring-white/30"}`}>
                      <span className="block text-sm font-bold text-white">{c.objects[id].name}</span>
                      <span className={`mt-1 flex items-center gap-1.5 text-[0.72rem] ${up ? "text-gold-soft" : "text-white/45"}`}>
                        <i aria-hidden className={`inline-block h-1.5 w-1.5 rounded-full ${up ? "bg-gold" : "bg-white/30"}`} /> {up ? c.visible : c.below}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
