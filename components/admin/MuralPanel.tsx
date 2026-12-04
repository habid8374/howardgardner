"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Eye, EyeOff, FileText, ImagePlus, Images, Paperclip, Pencil, Pin, Plus, Star, Trash2, X } from "lucide-react";
import { ApiError, MAX_FILE_MB, MURAL_KINDS, MURAL_MAX_PHOTOS, muralPhotoUrl, MURAL_LIMITS, campusName, muralApi, todayBogota, type Campus, type MuralInput, type MuralKind, type MuralPost } from "@/lib/records";
import { getDictionary } from "@/lib/dictionaries";
import { Nota } from "@/components/mural/MuralTablero";
import { KIND_STYLE } from "@/components/mural/estilos";
import { Drawer, input } from "./ui";

type Lang = "es" | "en";

const TXT = {
  es: {
    title: "Mural de familias",
    lead: "Publica comunicados, circulares, eventos, recordatorios y logros. Los padres los ven en la página Mural de familias y pueden compartirlos por WhatsApp o agregar los eventos a su calendario.",
    new: "Nueva publicación", edit: "Editar publicación", close: "Cerrar",
    see: "Ver el mural", empty: "Todavía no hay publicaciones. Crea la primera con el botón «Nueva publicación».",
    kind: "Tipo", titleEs: "Título", bodyEs: "Texto", english: "Versión en inglés (opcional)", titleEn: "Título en inglés", bodyEn: "Texto en inglés",
    englishHelp: "Si lo dejas vacío, en la versión en inglés del sitio se muestra el texto en español.",
    eventDate: "Fecha del evento", eventHelp: "Opcional. Con fecha, la publicación aparece en «Próximas fechas» con cuenta regresiva y botón para el calendario.",
    eventTime: "Hora", eventTimePh: "Ej.: 8:00 a. m.", place: "Lugar", placePh: "Ej.: Patio principal",
    campus: "Sede", allCampuses: "Todas las sedes",
    pinned: "Fijar arriba como importante", published: "Publicada (visible para los padres)",
    file: "Circular o imagen adjunta", fileHelp: `PDF, JPG, PNG o WEBP, hasta ${MAX_FILE_MB} MB. Primero guarda la publicación y luego adjunta el archivo.`,
    pickFile: "Adjuntar archivo", removeFile: "Quitar archivo", saveFirst: "Guarda la publicación para poder adjuntar un archivo.",
    save: "Guardar", saving: "Guardando…", del: "Borrar", confirmDel: "¿Borrar esta publicación? No se puede deshacer.",
    preview: "Así la verán los padres", draft: "Borrador", live: "Publicada",
    photos: "Fotos del álbum", photosHelp: `Hasta ${MURAL_MAX_PHOTOS} fotos (JPG, PNG o WEBP). Se reducen solas para que carguen rápido y se les quita la ubicación y los datos de la cámara. La primera es la portada.`,
    addPhotos: "Agregar fotos", uploading: "Subiendo {i} de {n}…", cover: "Portada", makeCover: "Usar como portada", removePhoto: "Quitar foto", confirmPhoto: "¿Quitar esta foto del álbum?",
    photoCount: "{n} fotos",
    errors: { toomany: `El álbum ya tiene ${MURAL_MAX_PHOTOS} fotos.`, phototype: "Una de las fotos no es una imagen válida (usa JPG, PNG o WEBP).", photosize: "Una de las fotos es demasiado grande.", generic: "No se pudo guardar. Revisa los campos e inténtalo de nuevo.", filetype: "El archivo debe ser PDF, JPG, PNG o WEBP.", filesize: `El archivo supera ${MAX_FILE_MB} MB.`, forbidden: "No tienes permiso para publicar en el mural.", load: "No se pudo cargar el mural." },
  },
  en: {
    title: "Family board",
    lead: "Post announcements, circulars, events, reminders and achievements. Parents see them on the Family board page and can share them on WhatsApp or add events to their calendar.",
    new: "New post", edit: "Edit post", close: "Close",
    see: "View the board", empty: "There are no posts yet. Create the first one with “New post”.",
    kind: "Type", titleEs: "Title (Spanish)", bodyEs: "Text (Spanish)", english: "English version (optional)", titleEn: "Title in English", bodyEn: "Text in English",
    englishHelp: "If empty, the English site shows the Spanish text.",
    eventDate: "Event date", eventHelp: "Optional. With a date, the post shows in “Upcoming dates” with a countdown and a calendar button.",
    eventTime: "Time", eventTimePh: "E.g. 8:00 a.m.", place: "Place", placePh: "E.g. Main courtyard",
    campus: "Campus", allCampuses: "All campuses",
    pinned: "Pin to the top as important", published: "Published (visible to parents)",
    file: "Attached circular or image", fileHelp: `PDF, JPG, PNG or WEBP, up to ${MAX_FILE_MB} MB. Save the post first, then attach the file.`,
    pickFile: "Attach file", removeFile: "Remove file", saveFirst: "Save the post to attach a file.",
    save: "Save", saving: "Saving…", del: "Delete", confirmDel: "Delete this post? This cannot be undone.",
    preview: "What parents will see", draft: "Draft", live: "Published",
    photos: "Album photos", photosHelp: `Up to ${MURAL_MAX_PHOTOS} photos (JPG, PNG or WEBP). They are resized to load fast and their location and camera data are removed. The first one is the cover.`,
    addPhotos: "Add photos", uploading: "Uploading {i} of {n}…", cover: "Cover", makeCover: "Use as cover", removePhoto: "Remove photo", confirmPhoto: "Remove this photo from the album?",
    photoCount: "{n} photos",
    errors: { toomany: `The album already has ${MURAL_MAX_PHOTOS} photos.`, phototype: "One of the photos is not a valid image (use JPG, PNG or WEBP).", photosize: "One of the photos is too large.", generic: "Could not save. Check the fields and try again.", filetype: "The file must be a PDF, JPG, PNG or WEBP.", filesize: `The file is larger than ${MAX_FILE_MB} MB.`, forbidden: "You don't have permission to post on the board.", load: "Could not load the board." },
  },
};

const EMPTY: MuralInput = {
  kind: "comunicado", titleEs: "", titleEn: "", bodyEs: "", bodyEn: "", eventDate: "", eventTime: "", place: "",
  pinned: false, published: true, campus: null,
};

export default function MuralPanel({ campuses, lang, userCampus }: { campuses: Campus[]; lang: Lang; userCampus: string | null }) {
  const x = TXT[lang];
  const pub = getDictionary(lang).mural;
  const [posts, setPosts] = useState<MuralPost[] | null>(null);
  const [edit, setEdit] = useState<{ id?: string; value: MuralInput; post?: MuralPost } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [bad, setBad] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const today = todayBogota();

  const load = useCallback(async () => {
    try { setPosts((await muralApi.list()).posts); } catch { setError(x.errors.load); setPosts([]); }
  }, [x.errors.load]);
  useEffect(() => {
    let vivo = true;
    muralApi.list().then((r) => vivo && setPosts(r.posts)).catch(() => { if (vivo) { setError(x.errors.load); setPosts([]); } });
    return () => { vivo = false; };
  }, [x.errors.load]);

  const open = (p?: MuralPost) => {
    setError(null); setBad([]);
    setEdit(p
      ? { id: p.id, post: p, value: { kind: p.kind, titleEs: p.titleEs, titleEn: p.titleEn, bodyEs: p.bodyEs, bodyEn: p.bodyEn, eventDate: p.eventDate, eventTime: p.eventTime, place: p.place, pinned: p.pinned, published: p.published, campus: p.campus } }
      : { value: { ...EMPTY, campus: userCampus } });
  };
  const set = <K extends keyof MuralInput>(k: K, v: MuralInput[K]) => setEdit((e) => (e ? { ...e, value: { ...e.value, [k]: v } } : e));
  const showErr = (err: unknown) => {
    const code = err instanceof ApiError ? String(err.data.error ?? "") : "";
    setBad(err instanceof ApiError && Array.isArray(err.data.fields) ? (err.data.fields as string[]) : []);
    setError((x.errors as Record<string, string>)[code] ?? x.errors.generic);
  };

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    if (!edit) return;
    setBusy(true); setError(null); setBad([]);
    try {
      const saved = await muralApi.save(edit.value, edit.id);
      await load();
      // Si es nueva, el panel queda abierto para poder adjuntar la circular
      if (!edit.id) setEdit({ id: saved.id, post: saved, value: edit.value });
      else setEdit(null);
    } catch (err) { showErr(err); } finally { setBusy(false); }
  }

  async function onFile(file: File | undefined) {
    if (!file || !edit?.id) return;
    setBusy(true); setError(null);
    try { const p = await muralApi.upload(edit.id, file); setEdit((e) => (e ? { ...e, post: p } : e)); await load(); }
    catch (err) { showErr(err); } finally { setBusy(false); }
  }
  // Fotos: se reducen en el navegador (máx. 2400 px) antes de subirlas, de a una, para no pasar el límite de tamaño
  async function shrink(file: File): Promise<Blob> {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
      const scale = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
      const c = document.createElement("canvas");
      c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
      c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
      bmp.close();
      return await new Promise<Blob>((ok, ko) => c.toBlob((b) => (b ? ok(b) : ko(new Error("blob"))), "image/jpeg", 0.88));
    } catch { return file; }
  }
  async function onPhotos(list: FileList | null) {
    if (!list?.length || !edit?.id) return;
    const files = [...list].slice(0, Math.max(0, MURAL_MAX_PHOTOS - (edit.post?.photos.length ?? 0)));
    if (!files.length) { setError(x.errors.toomany); return; }
    setBusy(true); setError(null);
    try {
      for (const [i, f] of files.entries()) {
        setProgress(x.uploading.replace("{i}", String(i + 1)).replace("{n}", String(files.length)));
        const p = await muralApi.addPhoto(edit.id, await shrink(f), f.name.replace(/\.[^.]+$/, "") + ".jpg");
        setEdit((e) => (e ? { ...e, post: p } : e));
      }
      await load();
    } catch (err) { showErr(err); } finally { setBusy(false); setProgress(null); }
  }
  async function onPhotoAction(photo: string, action: "cover" | "remove") {
    if (!edit?.id || (action === "remove" && !window.confirm(x.confirmPhoto))) return;
    setBusy(true); setError(null);
    try {
      const p = action === "cover" ? await muralApi.coverPhoto(edit.id, photo) : await muralApi.removePhoto(edit.id, photo);
      setEdit((e) => (e ? { ...e, post: p } : e)); await load();
    } catch (err) { showErr(err); } finally { setBusy(false); }
  }

  async function onRemoveFile() {
    if (!edit?.id) return;
    setBusy(true);
    try { const p = await muralApi.removeFile(edit.id); setEdit((e) => (e ? { ...e, post: p } : e)); await load(); }
    catch (err) { showErr(err); } finally { setBusy(false); }
  }
  async function onDelete() {
    if (!edit?.id || !window.confirm(x.confirmDel)) return;
    setBusy(true);
    try { await muralApi.remove(edit.id); setEdit(null); await load(); } catch (err) { showErr(err); } finally { setBusy(false); }
  }

  // Vista previa en vivo con el mismo diseño del sitio
  const preview: MuralPost | null = useMemo(() => edit ? {
    ...edit.value, id: edit.id ?? "vista", createdAt: edit.post?.createdAt ?? new Date().toISOString(), updatedAt: new Date().toISOString(),
    attachment: edit.post?.attachment ?? "", hasFile: !!edit.post?.hasFile, isImage: !!edit.post?.isImage, author: "", photos: edit.post?.photos ?? [],
    titleEs: edit.value.titleEs || (lang === "es" ? "Título de la publicación" : "Post title"),
  } : null, [edit, lang]);

  const v = edit?.value;
  const cls = (k: string) => `${input} mt-2 ${bad.includes(k) ? "!border-red-600" : ""}`;

  return (
    <section aria-labelledby="t-mural">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 id="t-mural" className="h-display text-[2.2rem] leading-tight">{x.title}</h1>
          <p className="mt-1 max-w-2xl text-muted">{x.lead}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={`/${lang}/${lang === "es" ? "mural" : "board"}`} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink/20 px-4 text-sm font-semibold hover:bg-paper-2"><Eye size={16} aria-hidden /> {x.see}</a>
          <button type="button" onClick={() => open()} className="btn btn-primary !min-h-11 !text-sm"><Plus size={16} aria-hidden /> {x.new}</button>
        </div>
      </div>

      {posts === null ? (
        <p className="mt-8 text-muted">…</p>
      ) : posts.length === 0 ? (
        <p className="mt-8 rounded-2xl bg-white p-8 text-center text-muted ring-1 ring-line">{error ?? x.empty}</p>
      ) : (
        <ul className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {posts.map((p) => {
            const k = KIND_STYLE[p.kind];
            const Icon = k.icon;
            return (
              <li key={p.id} className="flex flex-col rounded-2xl bg-white p-5 ring-1 ring-line">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold" style={{ background: k.soft, color: k.color }}><Icon size={13} aria-hidden /> {pub.kinds[p.kind]}</span>
                  {p.pinned && <span className="inline-flex items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-xs font-bold text-ink"><Pin size={12} aria-hidden /> {pub.pinned}</span>}
                  <span className={`ml-auto inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${p.published ? "bg-[#e3f4ea] text-[#0f6b3a]" : "bg-paper-2 text-muted"}`}>
                    {p.published ? <Eye size={12} aria-hidden /> : <EyeOff size={12} aria-hidden />} {p.published ? x.live : x.draft}
                  </span>
                </div>
                <h2 className="mt-3 line-clamp-2 text-lg font-bold">{p.titleEs}</h2>
                <p className="mt-1 text-sm text-muted">
                  {p.eventDate && <>{p.eventDate}{p.eventTime ? ` · ${p.eventTime}` : ""} · </>}
                  {p.campus ? campusName(campuses.find((c) => c.id === p.campus) ?? ({ nameEs: p.campus, nameEn: p.campus } as Campus), lang) : x.allCampuses}
                  {p.hasFile && <> · <FileText size={13} className="inline" aria-hidden /></>}
                  {p.photos.length > 0 && <> · <Images size={13} className="inline" aria-hidden /> {x.photoCount.replace("{n}", String(p.photos.length))}</>}
                </p>
                <button type="button" onClick={() => open(p)} className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-full border border-ink/20 px-4 text-sm font-semibold hover:bg-paper-2">
                  <Pencil size={14} aria-hidden /> {x.edit}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <Drawer open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? x.edit : x.new} closeLabel={x.close}>
        {v && (
          <form onSubmit={onSave} className="flex flex-col gap-5 pb-8" noValidate>
            <fieldset>
              <legend className="text-sm font-semibold">{x.kind}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {MURAL_KINDS.map((k) => {
                  const st = KIND_STYLE[k]; const Icon = st.icon; const on = v.kind === k;
                  return (
                    <button key={k} type="button" aria-pressed={on} onClick={() => set("kind", k as MuralKind)}
                      className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold ring-1 ${on ? "text-white ring-transparent" : "bg-white ring-line"}`}
                      style={on ? { background: st.color } : { color: st.color }}>
                      <Icon size={15} aria-hidden /> {pub.kinds[k]}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <label className="block">
              <span className="text-sm font-semibold">{x.titleEs} *</span>
              <input value={v.titleEs} onChange={(e) => set("titleEs", e.target.value)} maxLength={MURAL_LIMITS.title} required aria-invalid={bad.includes("titleEs")} className={cls("titleEs")} />
            </label>
            <label className="block">
              <span className="text-sm font-semibold">{x.bodyEs}</span>
              <textarea value={v.bodyEs} onChange={(e) => set("bodyEs", e.target.value)} rows={5} maxLength={MURAL_LIMITS.body} className={`${cls("bodyEs")} py-3`} />
            </label>

            <div className="rounded-2xl bg-white p-4 ring-1 ring-line">
              <p className="text-sm font-semibold">{x.eventDate}</p>
              <p className="text-xs text-muted">{x.eventHelp}</p>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input type="date" value={v.eventDate} onChange={(e) => set("eventDate", e.target.value)} aria-label={x.eventDate} aria-invalid={bad.includes("eventDate")} className={cls("eventDate")} />
                <input value={v.eventTime} onChange={(e) => set("eventTime", e.target.value)} placeholder={x.eventTimePh} aria-label={x.eventTime} maxLength={MURAL_LIMITS.time} className={cls("eventTime")} />
                <input value={v.place} onChange={(e) => set("place", e.target.value)} placeholder={x.placePh} aria-label={x.place} maxLength={MURAL_LIMITS.place} className={cls("place")} />
              </div>
            </div>

            {campuses.length > 1 && !userCampus && (
              <label className="block">
                <span className="text-sm font-semibold">{x.campus}</span>
                <select value={v.campus ?? ""} onChange={(e) => set("campus", e.target.value || null)} className={`${input} mt-2`}>
                  <option value="">{x.allCampuses}</option>
                  {campuses.filter((c) => c.status !== "hidden").map((c) => <option key={c.id} value={c.id}>{campusName(c, lang)}</option>)}
                </select>
              </label>
            )}

            <div className="flex flex-col gap-1 rounded-2xl bg-white p-4 ring-1 ring-line">
              <label className="flex min-h-11 items-center justify-between gap-3"><span className="text-sm">{x.pinned}</span>
                <input type="checkbox" checked={v.pinned} onChange={(e) => set("pinned", e.target.checked)} className="h-5 w-5 accent-[var(--navy)]" /></label>
              <label className="flex min-h-11 items-center justify-between gap-3 border-t border-line pt-2"><span className="text-sm">{x.published}</span>
                <input type="checkbox" checked={v.published} onChange={(e) => set("published", e.target.checked)} className="h-5 w-5 accent-[var(--navy)]" /></label>
            </div>

            <div className="rounded-2xl bg-white p-4 ring-1 ring-line">
              <p className="text-sm font-semibold">{x.photos}</p>
              <p className="text-xs text-muted">{x.photosHelp}</p>
              {edit?.id ? (
                <>
                  {(edit.post?.photos.length ?? 0) > 0 && (
                    <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
                      {edit.post!.photos.map((f, i) => (
                        <li key={f.id} className={`relative aspect-square overflow-hidden rounded-xl bg-paper-2 ${i === 0 ? "ring-2 ring-gold" : "ring-1 ring-line"}`}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={muralPhotoUrl(edit.id!, f.id, "t")} alt="" loading="lazy" className="h-full w-full object-cover" />
                          {i === 0 && <span className="absolute left-1.5 top-1.5 rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold text-ink">{x.cover}</span>}
                          <span className="absolute bottom-1 right-1 flex gap-1">
                            {i > 0 && (
                              <button type="button" disabled={busy} onClick={() => onPhotoAction(f.id, "cover")} aria-label={x.makeCover} title={x.makeCover}
                                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-ink shadow"><Star size={15} aria-hidden /></button>
                            )}
                            <button type="button" disabled={busy} onClick={() => onPhotoAction(f.id, "remove")} aria-label={x.removePhoto} title={x.removePhoto}
                              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-red-700 shadow"><Trash2 size={15} aria-hidden /></button>
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {(edit.post?.photos.length ?? 0) < MURAL_MAX_PHOTOS && (
                    <label className={`mt-3 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-white ${busy ? "opacity-60" : ""}`}>
                      <ImagePlus size={16} aria-hidden /> {progress ?? x.addPhotos}
                      <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy}
                        onChange={(e) => { onPhotos(e.target.files); e.target.value = ""; }} />
                    </label>
                  )}
                </>
              ) : <p className="mt-2 text-xs font-semibold text-navy">{x.saveFirst}</p>}
            </div>

            <div className="rounded-2xl bg-white p-4 ring-1 ring-line">
              <p className="text-sm font-semibold">{x.file}</p>
              <p className="text-xs text-muted">{x.fileHelp}</p>
              {edit?.id ? (
                edit.post?.hasFile ? (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-2 rounded-full bg-paper-2 px-3 py-2 text-sm"><Paperclip size={14} aria-hidden /> {edit.post.attachment}</span>
                    <button type="button" onClick={onRemoveFile} disabled={busy} className="inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-sm font-semibold text-red-700 hover:bg-red-50"><X size={14} aria-hidden /> {x.removeFile}</button>
                  </div>
                ) : (
                  <label className="mt-3 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-ink/20 px-4 text-sm font-semibold hover:bg-paper-2">
                    <Paperclip size={15} aria-hidden /> {x.pickFile}
                    <input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={(e) => onFile(e.target.files?.[0])} />
                  </label>
                )
              ) : <p className="mt-2 text-xs font-semibold text-navy">{x.saveFirst}</p>}
            </div>

            <details className="rounded-2xl bg-white p-4 ring-1 ring-line">
              <summary className="cursor-pointer text-sm font-semibold">{x.english}</summary>
              <p className="mt-1 text-xs text-muted">{x.englishHelp}</p>
              <input value={v.titleEn} onChange={(e) => set("titleEn", e.target.value)} placeholder={x.titleEn} aria-label={x.titleEn} maxLength={MURAL_LIMITS.title} className={cls("titleEn")} />
              <textarea value={v.bodyEn} onChange={(e) => set("bodyEn", e.target.value)} placeholder={x.bodyEn} aria-label={x.bodyEn} rows={4} maxLength={MURAL_LIMITS.body} className={`${cls("bodyEn")} py-3`} />
            </details>

            {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-800">{error}</p>}

            <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-2 border-t border-line bg-paper px-4 py-3 sm:-mx-6 sm:px-6">
              <button type="submit" disabled={busy} className="btn btn-primary !min-h-11 !text-sm">{busy ? x.saving : x.save}</button>
              {edit?.id && <button type="button" onClick={onDelete} disabled={busy} className="ml-auto inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-red-700 hover:bg-red-50"><Trash2 size={15} aria-hidden /> {x.del}</button>}
            </div>

            {preview && (
              <div>
                <p className="mb-5 text-xs font-bold uppercase tracking-[0.14em] text-muted">{x.preview}</p>
                <div className="pt-3"><Nota p={preview} lang={lang} t={pub} today={today} shareBase="" /></div>
              </div>
            )}
          </form>
        )}
      </Drawer>
    </section>
  );
}
