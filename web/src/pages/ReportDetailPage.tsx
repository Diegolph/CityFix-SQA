import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { REPORT_STATUSES, type ReportStatus } from '@cityfix/shared';
import { imageUrl } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import {
  useAddComment, useAssign, useAssignments, useChangeStatus, useComments, useDeleteComment, useDeleteReport, useHistory, useReport, useStaff,
} from '../hooks/queries';
import { can, useCurrentUser } from '../lib/permissions';
import { buildTimeline } from '../lib/timeline';
import { ROLE_LABEL, STATUS_LABEL, errorMessage, formatDate } from '../lib/format';

export function ReportDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const report = useReport(id);
  const history = useHistory(id);
  const assignments = useAssignments(id);
  const comments = useComments(id);
  const changeStatus = useChangeStatus(id);
  const deleteReport = useDeleteReport();
  const addComment = useAddComment(id);
  const deleteComment = useDeleteComment(id);
  const [comment, setComment] = useState('');
  const user = useCurrentUser();
  const isAdmin = can.manageCatalog(user);
  const staff = useStaff(isAdmin);
  const assign = useAssign(id);

  if (report.isLoading) return <p className="muted">Cargando…</p>;
  if (report.isError || !report.data) {
    return <p className="error">No se encontró el reporte. <Link to="/reports">Volver</Link></p>;
  }
  const r = report.data;
  const img = imageUrl(r.imageUrl);

  const onDelete = () => {
    if (!confirm(`¿Eliminar "${r.title}"? Esta acción no se puede deshacer.`)) return;
    deleteReport.mutate(r.id, { onSuccess: () => navigate('/reports', { replace: true }) });
  };

  const onComment = (e: FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;
    addComment.mutate(comment.trim(), { onSuccess: () => setComment('') });
  };

  return (
    <>
      <header className="page-header">
        <div>
          <Link to="/reports" className="muted small">← Reportes</Link>
          <h1>{r.title}</h1>
          <p className="muted small">
            {r.category.name} · por {r.author.name} · {formatDate(r.createdAt)}
          </p>
        </div>
        <StatusBadge status={r.status} />
      </header>

      <div className="two-col">
        <section className="card">
          {img && <img src={img} alt={`Foto del reporte ${r.title}`} className="report-img" />}
          <p className="description">{r.description}</p>
          {r.latitude != null && r.longitude != null && (
            <p className="small">
              Ubicación: {r.latitude.toFixed(5)}, {r.longitude.toFixed(5)} ·{' '}
              <a href={`https://www.openstreetmap.org/?mlat=${r.latitude}&mlon=${r.longitude}#map=18/${r.latitude}/${r.longitude}`} target="_blank" rel="noreferrer">
                Ver en mapa
              </a>
            </p>
          )}
        </section>

        <div className="stack">
          <section className="card">
            <h2>Gestión</h2>
            <label>
              Responsable
              {isAdmin ? (
                <select
                  value={r.assignee?.id ?? ''}
                  disabled={assign.isPending || staff.isLoading}
                  onChange={(e) => assign.mutate(e.target.value || null)}
                >
                  <option value="">Sin asignar</option>
                  {/* El responsable actual puede no venir en la lista si cambió de rol. */}
                  {r.assignee && !staff.data?.some((u) => u.id === r.assignee!.id) && (
                    <option value={r.assignee.id}>{r.assignee.name}</option>
                  )}
                  {staff.data?.map((u) => <option key={u.id} value={u.id}>{u.name} ({ROLE_LABEL[u.role]})</option>)}
                </select>
              ) : (
                <span className="field-value">{r.assignee?.name ?? 'Sin asignar'}</span>
              )}
            </label>
            {assign.isError && <p className="error">{errorMessage(assign.error)}</p>}
            <label>
              Cambiar estado
              <select
                value={r.status}
                disabled={changeStatus.isPending || !can.changeStatus(user, r)}
                onChange={(e) => changeStatus.mutate(e.target.value as ReportStatus)}
              >
                {REPORT_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
              </select>
            </label>
            {!can.changeStatus(user, r) && <p className="muted small">Solo puedes cambiar el estado de reportes asignados a ti.</p>}
            {changeStatus.isError && <p className="error">{errorMessage(changeStatus.error)}</p>}
            {isAdmin && <button className="btn btn-danger" onClick={onDelete} disabled={deleteReport.isPending}>Eliminar reporte</button>}
            {deleteReport.isError && <p className="error">{errorMessage(deleteReport.error)}</p>}
          </section>

          <section className="card">
            <h2>Historial</h2>
            <ol className="timeline">
              {buildTimeline(history.data, assignments.data).map((e) => (
                <li key={e.id} className={`timeline-${e.kind}`}>
                  <strong>{e.title}</strong>
                  <span className="muted small">{e.by} · {formatDate(e.at)}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>

      <section className="card">
        <h2>Comentarios ({comments.data?.meta.total ?? r.commentsCount})</h2>
        <ul className="comments">
          {comments.data?.data.map((c) => (
            <li key={c.id}>
              <div>
                <strong>{c.author.name}</strong> <span className="muted small">{formatDate(c.createdAt)}</span>
                <p>{c.content}</p>
              </div>
              {(isAdmin || c.author.id === user?.id) && <button
                className="btn btn-ghost small"
                aria-label={`Eliminar comentario de ${c.author.name}`}
                onClick={() => confirm('¿Eliminar este comentario?') && deleteComment.mutate(c.id)}
              >
                Eliminar
              </button>}
            </li>
          ))}
        </ul>
        <form onSubmit={onComment} className="comment-form">
          <textarea
            aria-label="Nuevo comentario"
            placeholder="Escribe un comentario para el ciudadano…"
            maxLength={1000}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
          <button className="btn btn-primary" disabled={addComment.isPending || !comment.trim()}>Comentar</button>
        </form>
        {addComment.isError && <p className="error">{errorMessage(addComment.error)}</p>}
      </section>
    </>
  );
}
