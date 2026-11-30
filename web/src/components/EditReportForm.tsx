import { useId, useState, type ChangeEvent, type FormEvent } from 'react';
import { updateReportSchema, type ReportDto } from '@cityfix/shared';
import { useCategories, useUpdateReport } from '../hooks/queries';
import { errorMessage } from '../lib/format';

type Field = 'title' | 'description' | 'categoryId' | 'latitude' | 'longitude';

const MESSAGES: Record<Field, string> = {
  title: 'El título debe tener entre 3 y 120 caracteres.',
  description: 'Describe el problema con 10 a 2000 caracteres.',
  categoryId: 'Elige una categoría.',
  latitude: 'Latitud inválida (entre -90 y 90).',
  longitude: 'Longitud inválida (entre -180 y 180).',
};

/** Formulario inline para editar un reporte existente (ciudadano mientras esté abierto, o admin). */
export function EditReportForm({ report, onClose }: { report: ReportDto; onClose: () => void }) {
  const uid = useId();
  const categories = useCategories();
  const update = useUpdateReport(report.id);
  const [form, setForm] = useState({
    title: report.title,
    categoryId: report.category.id,
    description: report.description,
    latitude: report.latitude != null ? String(report.latitude) : '',
    longitude: report.longitude != null ? String(report.longitude) : '',
  });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});

  const set = (k: Field) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((prev) => ({ ...prev, [k]: e.target.value }));

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = updateReportSchema.safeParse(form);
    const next: Partial<Record<Field, string>> = {};
    const latEmpty = form.latitude.trim() === '';
    const lngEmpty = form.longitude.trim() === '';
    if (!parsed.success) {
      const fe = parsed.error.flatten().fieldErrors;
      for (const k of Object.keys(fe) as Field[]) {
        next[k] = k === 'longitude' && latEmpty !== lngEmpty
          ? 'Escribe latitud y longitud, o deja ambas vacías.'
          : MESSAGES[k];
      }
    }
    setErrors(next);
    if (!parsed.success) return;
    update.mutate(parsed.data, { onSuccess: () => onClose() });
  };

  const err = (k: Field) => errors[k] && <span id={`${uid}-${k}-error`} className="error small">{errors[k]}</span>;
  const aria = (k: Field) => ({ 'aria-invalid': !!errors[k], 'aria-describedby': errors[k] ? `${uid}-${k}-error` : undefined });

  return (
    <form className="report-form edit-report-form" onSubmit={onSubmit} noValidate>
      <div className="field">
        <label htmlFor={`${uid}-title`}>Título</label>
        <input id={`${uid}-title`} value={form.title} onChange={set('title')} maxLength={120} {...aria('title')} />
        <div className="field-meta">
          {err('title')}
          <span className="muted small char-count">{form.title.length}/120</span>
        </div>
      </div>

      <label>
        Categoría
        <select value={form.categoryId} onChange={set('categoryId')} {...aria('categoryId')}>
          {!categories.data?.some((c) => c.id === report.category.id) && (
            <option value={report.category.id}>{report.category.name}</option>
          )}
          {categories.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        {err('categoryId')}
      </label>

      <div className="field">
        <label htmlFor={`${uid}-description`}>Descripción</label>
        <textarea id={`${uid}-description`} value={form.description} onChange={set('description')} maxLength={2000} {...aria('description')} />
        <div className="field-meta">
          {err('description')}
          <span className="muted small char-count">{form.description.length}/2000</span>
        </div>
      </div>

      <fieldset>
        <legend>Ubicación (opcional)</legend>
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
      </fieldset>

      {update.isError && <p className="error" role="alert">{errorMessage(update.error)}</p>}

      <div className="row">
        <button type="submit" className="btn btn-primary" disabled={update.isPending}>
          {update.isPending ? 'Guardando…' : 'Guardar cambios'}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onClose} disabled={update.isPending}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
