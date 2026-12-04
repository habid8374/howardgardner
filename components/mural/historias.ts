/* Fotos del mural como "historias": diapositivas de cada publicación y grupos por categoría. */
import { MURAL_KINDS, muralPhotoUrl, type MuralKind, type MuralPost } from "@/lib/records";

export type Slide = { key: string; postId: string; kind: MuralKind; src: string; thumb: string; w: number; h: number; createdAt: string };
export type StoryGroup = { kind: MuralKind; slides: Slide[]; cover: Slide; latest: string; postIds: string[] };

/** Fotos de una publicación: el álbum y, si no tiene, la imagen adjunta de antes. */
export function slidesOf(p: MuralPost): Slide[] {
  const photos = (p.photos ?? []).map((f) => ({
    key: `${p.id}:${f.id}`, postId: p.id, kind: p.kind, createdAt: p.createdAt,
    src: muralPhotoUrl(p.id, f.id, "g"), thumb: muralPhotoUrl(p.id, f.id, "t"), w: f.w, h: f.h,
  }));
  if (photos.length || !(p.hasFile && p.isImage)) return photos;
  const src = `/api/mural/${p.id}/adjunto`;
  return [{ key: `${p.id}:adjunto`, postId: p.id, kind: p.kind, createdAt: p.createdAt, src, thumb: src, w: 1600, h: 1000 }];
}

/** Una historia por categoría con fotos, de la más reciente a la más antigua. */
export function storyGroups(posts: MuralPost[]): StoryGroup[] {
  const byNew = [...posts].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return MURAL_KINDS.map((kind) => {
    const ps = byNew.filter((p) => p.kind === kind && slidesOf(p).length);
    const slides = ps.flatMap(slidesOf);
    return slides.length ? { kind, slides, cover: slides[0], latest: ps[0].createdAt, postIds: ps.map((p) => p.id) } : null;
  })
    .filter((g): g is StoryGroup => g !== null)
    .sort((a, b) => b.latest.localeCompare(a.latest));
}

/* Publicaciones ya vistas en el visor (solo en este navegador; es una comodidad, no un dato del colegio). */
const KEY = "hg-mural-vistas";
const listeners = new Set<() => void>();
export const seenStore = {
  subscribe(fn: () => void) { listeners.add(fn); return () => listeners.delete(fn); },
  get(): string { try { return localStorage.getItem(KEY) ?? ""; } catch { return ""; } },
  server: () => "",
  add(ids: string[]) {
    try {
      const cur = new Set(seenStore.get().split(",").filter(Boolean));
      const before = cur.size;
      ids.forEach((id) => cur.add(id));
      if (cur.size === before) return;
      localStorage.setItem(KEY, [...cur].slice(-300).join(","));
    } catch { /* sin almacenamiento: no pasa nada */ }
    listeners.forEach((fn) => fn());
  },
};
