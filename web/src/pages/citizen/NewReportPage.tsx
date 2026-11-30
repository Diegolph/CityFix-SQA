import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { createReportSchema } from '@cityfix/shared';
import { ApiError } from '../../api/client';
import { PointMap } from '../../components/map/PointMap';
import { useCategories, useCreateReport } from '../../hooks/queries';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

type Field = 'title' | 'description' | 'categoryId' | 'latitude' | 'longitude' | 'image';

const MESSAGES: Record<Exclude<Field, 'image'>, string> = {
  title: 'El título debe tener entre 3 y 120 caracteres.',
  description: 'Describe el problema con 10 a 2000 caracteres.',
  categoryId: 'Elige una categoría.',
  latitude: 'Latitud inválida (entre -90 y 90).',
  longitude: 'Longitud inválida (entre -180 y 180).',
};

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function validateImage(file: File | null): string | null {
  if (!file) return null;
  if (!IMAGE_TYPES.includes(file.type)) return 'La foto debe ser JPG, PNG o WebP.';
  if (file.size > MAX_IMAGE_BYTES) return 'La foto no puede pesar más de 5 MB.';
  return null;
}

export function NewReportPage() {
  useDocumentTitle('Nuevo reporte');
  const uid = useId();
  const navigate = useNavigate();
  const categories = useCategories();
  const create = useCreateReport();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({ title: '', description: '', categoryId: '', latitude: '', longitude: '' });
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  useEffect(() => {
    if (!image) return setPreview(null);
    const url = URL.createObjectURL(image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  const set = (k: keyof typeof form) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const clearImage = () => {
    setImage(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setErrors((prev) => {
      if (!prev.image) return prev;
      const rest = { ...prev };
      delete rest.image;
      return rest;
    });
  };

  const lat = Number(form.latitude);
  const lng = Number(form.longitude);
  const point: [number, number] | null =
    form.latitude.trim() && form.longitude.trim() && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? [lat, lng] : null;
  const pickPoint = (la: number, lo: number) =>
    setForm((f) => ({ ...f, latitude: la.toFixed(6), longitude: lo.toFixed(6) }));

  const useMyLocation = () => {
    if (!navigator.geolocation) return setGeoError('Tu navegador no permite obtener la ubicación.');
    setLocating(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((f) => ({ ...f, latitude: pos.coords.latitude.toFixed(6), longitude: pos.coords.longitude.toFixed(6) }));
        setLocating(false);
      },
      () => {
        setGeoError('No se pudo obtener tu ubicación. Puedes escribirla a mano.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = createReportSchema.safeParse({
      ...form,
      latitude: form.latitude || undefined,
      longitude: form.longitude || undefined,
    });
    const next: Partial<Record<Field, string>> = {};
    if (!parsed.success) {
      for (const k of Object.keys(parsed.error.flatten().fieldErrors) as (keyof typeof MESSAGES)[]) next[k] = MESSAGES[k];
    }
    if ((form.latitude.trim() === '') !== (form.longitude.trim() === '')) {
      next.longitude = 'Escribe latitud y longitud, o deja ambas vacías.';
    }
    const imageError = validateImage(image);
    if (imageError) next.image = imageError;
    setErrors(next);
    if (!parsed.success || Object.keys(next).length) return;

    const fd = new FormData();
    for (const [k, v] of Object.entries(parsed.data)) if (v !== undefined) fd.set(k, String(v));
    if (image) fd.set('image', image);
    create.mutate(fd, { onSuccess: (r) => navigate(`/mis-reportes/${r.id}`, { replace: true }) });
  };

  const serverError =
    create.error instanceof ApiError
      ? create.error.code === 'UPLOAD_ERROR' ? `Foto: ${create.error.message}` : create.error.message
      : create.error ? 'No se pudo enviar el reporte.' : null;

  const err = (k: Field) => errors[k] && <span id={`${k}-error`} className="error small">{errors[k]}</span>;
  const aria = (k: Field) => ({ 'aria-invalid': !!errors[k], 'aria-describedby': errors[k] ? `${k}-error` : undefined });

  return (
    <>
      <header className="page-header"><h1>Nuevo reporte</h1></header>
      <form className="card report-form" onSubmit={onSubmit} noValidate>
        <div className="field">
          <label htmlFor={`${uid}-title`}>Título</label>
          <input id={`${uid}-title`} value={form.title} onChange={set('title')} maxLength={120} placeholder="Ej. Bache frente al mercado" {...aria('title')} />
          <div className="field-meta">
            {err('title')}
            <span className="muted small char-count">{form.title.length}/120</span>
          </div>
        </div>
        <label>
          Categoría
          <select value={form.categoryId} onChange={set('categoryId')} {...aria('categoryId')}>
            <option value="">Elige una categoría</option>
            {categories.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          {err('categoryId')}
        </label>
        <div className="field">
          <label htmlFor={`${uid}-description`}>Descripción</label>
          <textarea id={`${uid}-description`} value={form.description} onChange={set('description')} maxLength={2000} placeholder="¿Qué pasa y desde cuándo? Da referencias del lugar." {...aria('description')} />
          <div className="field-meta">
            {err('description')}
            <span className="muted small char-count">{form.description.length}/2000</span>
          </div>
        </div>

        <fieldset>
          <legend>Ubicación (opcional)</legend>
          <p className="muted small">Toca el mapa para marcar el lugar; puedes arrastrar el pin.</p>
          <PointMap point={point} onChange={pickPoint} label="Elegir ubicación en el mapa" />
          <div className="row">
            <label>
              Latitud
              <input inputMode="decimal" value={form.latitude} onChange={set('latitude')} placeholder="17.0607" {...aria('latitude')} />
              {err('latitude')}
            </label>
            <label>
              Longitud
              <input inputMode="decimal" value={form.longitude} onChange={set('longitude')} placeholder="-96.7253" {...aria('longitude')} />
              {err('longitude')}
            </label>
          </div>
          <div className="row">
            <button type="button" className="btn" onClick={useMyLocation} disabled={locating}>
              {locating ? 'Obteniendo ubicación…' : 'Usar mi ubicación'}
            </button>
            {form.latitude && form.longitude && (
              <a className="small" target="_blank" rel="noreferrer"
                href={`https://www.openstreetmap.org/?mlat=${form.latitude}&mlon=${form.longitude}#map=18/${form.latitude}/${form.longitude}`}>
                Ver en mapa
              </a>
            )}
          </div>
          {geoError && <p className="error small">{geoError}</p>}
        </fieldset>

        <label>
          Foto (opcional · JPG, PNG o WebP, máx. 5 MB)
          <input ref={fileInputRef} type="file" accept={IMAGE_TYPES.join(',')} onChange={(e) => setImage(e.target.files?.[0] ?? null)} {...aria('image')} />
          {err('image')}
        </label>
        {(image || preview) && (
          <div className="preview-wrap">
            {preview && <img src={preview} alt="Vista previa de la foto" className="report-img preview" />}
            <button type="button" className="btn btn-ghost small" onClick={clearImage}>Quitar foto</button>
          </div>
        )}

        {serverError && <p className="error" role="alert">{serverError}</p>}
        <button className="btn btn-primary" type="submit" disabled={create.isPending}>
          {create.isPending ? 'Enviando…' : 'Enviar reporte'}
        </button>
      </form>
    </>
  );
}
