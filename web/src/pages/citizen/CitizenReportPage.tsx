import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { imageUrl } from '../../api/client';
import { EditReportForm } from '../../components/EditReportForm';
import { Pagination } from '../../components/Pagination';
import { ReportImage } from '../../components/ReportImage';
import { PointMap } from '../../components/map/PointMap';
import { Loading } from '../../components/States';
import { StatusBadge } from '../../components/StatusBadge';
import { useAddComment, useComments, useDeleteComment, useDeleteReport, useHistory, useReport } from '../../hooks/queries';
import { STATUS_COLOR } from '../../lib/mapData';
import { isStaff } from '../../store/sessionSlice';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { STATUS_LABEL, errorMessage, formatDate } from '../../lib/format';
import { useCurrentUser } from '../../lib/permissions';
import { buildTimeline } from '../../lib/timeline';

/** Vista del ciudadano: estado, historial y conversación con el municipio. Sin herramientas de gestión. */
export function CitizenReportPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const user = useCurrentUser();
  const report = useReport(id);
  // el historial es solo para el autor y el personal; a los demás la API responde 403
  const canSeeHistory = Boolean(report.data) && (report.data?.author.id === user?.id || isStaff(user));
  const history = useHistory(id, canSeeHistory);
  const [commentPage, setCommentPage] = useState(1);
  const comments = useComments(id, commentPage);
  const addComment = useAddComment(id);
  const deleteComment = useDeleteComment(id);
  const deleteReport = useDeleteReport();
  const [comment, setComment] = useState('');
  const [editing, setEditing] = useState(false);

  useDocumentTitle(report.data ? report.data.title : 'Detalle del reporte');

  useEffect(() => {
    setCommentPage(1);
    setEditing(false);
  }, [id]);

  useEffect(() => {
    if (comments.data && commentPage > 1 && commentPage > comments.data.meta.totalPages) {
      setCommentPage(Math.max(1, comments.data.meta.totalPages));
    }
  }, [comments.data, commentPage]);

  if (report.isLoading) return <Loading />;
  if (report.isError || !report.data) {
    return <p className="error">No se encontró el reporte. <Link to="/mis-reportes">Volver</Link></p>;
  }
  const r = report.data;
  const img = imageUrl(r.imageUrl);
  const mine = r.author.id === user?.id;

  const onComment = (e: FormEvent) => {
    e.preventDefault();
    if (comment.trim()) addComment.mutate(comment.trim(), { onSuccess: () => setComment('') });
  };

  const onDelete = () => {
    if (!confirm(`¿Eliminar tu reporte "${r.title}"? No se puede deshacer.`)) return;
    deleteReport.mutate(r.id, { onSuccess: () => navigate('/mis-reportes', { replace: true }) });
  };

  return (
    <>
      <header className="page-header">
        <div>
          <Link to="/mis-reportes" className="muted small">← Mis reportes</Link>
          <h1>{r.title}</h1>
          <p className="muted small">{r.category.name} · {formatDate(r.createdAt)}</p>
        </div>
        <StatusBadge status={r.status} />
      </header>

      <section className="card">
        {img && <ReportImage src={img} alt={`Foto del reporte ${r.title}`} />}
        {editing ? (
          <EditReportForm key={r.id} report={r} onClose={() => setEditing(false)} />
        ) : (
          <>
            <p className="description">{r.description}</p>
            {r.latitude != null && r.longitude != null && (
              <>
                <PointMap point={[r.latitude, r.longitude]} color={STATUS_COLOR[r.status]} legend={`Estado: ${STATUS_LABEL[r.status]}`} label="Ubicación del reporte" />
              <p className="small">
                Ubicación: {r.latitude.toFixed(5)}, {r.longitude.toFixed(5)} ·{' '}
                <a href={`https://www.openstreetmap.org/?mlat=${r.latitude}&mlon=${r.longitude}#map=18/${r.latitude}/${r.longitude}`} target="_blank" rel="noreferrer">Ver en mapa</a>
              </p>
              </>
            )}
          </>
        )}
        <p className="small">{r.assignee ? `Lo atiende: ${r.assignee.name}` : 'Aún no tiene responsable asignado.'}</p>
        {mine && (
          <div className="row">
            {r.status === 'OPEN' && !editing && (
              <button type="button" className="btn" onClick={() => setEditing(true)}>
                Editar reporte
              </button>
            )}
            <button type="button" className="btn btn-danger" onClick={onDelete} disabled={deleteReport.isPending}>Eliminar reporte</button>
          </div>
        )}
        {deleteReport.isError && <p className="error" role="alert">{errorMessage(deleteReport.error)}</p>}
      </section>

      {canSeeHistory && (
        <section className="card">
          <h2>Seguimiento</h2>
          <ol className="timeline">
            {buildTimeline(history.data).map((e) => (
              <li key={e.id} className={`timeline-${e.kind}`}>
                <strong>{e.title}</strong>
                <span className="muted small">{formatDate(e.at)}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="card">
        <h2>Comentarios ({comments.data?.meta.total ?? r.commentsCount})</h2>
        {comments.data?.data.length === 0 && <p className="muted">Sin comentarios todavía.</p>}
        <ul className="comments">
          {comments.data?.data.map((c) => (
            <li key={c.id}>
              <div>
                <strong>{c.author.name}</strong> <span className="muted small">{formatDate(c.createdAt)}</span>
                <p>{c.content}</p>
              </div>
              {c.author.id === user?.id && (
                <button
                  type="button"
                  className="btn btn-ghost small"
                  aria-label={`Eliminar comentario de ${c.author.name}`}
                  disabled={deleteComment.isPending}
                  onClick={() => confirm('¿Eliminar este comentario?') && deleteComment.mutate(c.id)}
                >
                  Eliminar
                </button>
              )}
            </li>
          ))}
        </ul>
        {deleteComment.isError && <p className="error" role="alert">{errorMessage(deleteComment.error)}</p>}
        {comments.data && <Pagination meta={comments.data.meta} onChange={setCommentPage} />}
        <form onSubmit={onComment} className="comment-form">
          <textarea aria-label="Nuevo comentario" placeholder="Agrega información o pregunta por tu reporte…" maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} />
          <div className="comment-actions">
            <span className="muted small char-count">{comment.length}/1000</span>
            <button className="btn btn-primary" disabled={addComment.isPending || !comment.trim()}>Comentar</button>
          </div>
        </form>
        {addComment.isError && <p className="error" role="alert">{errorMessage(addComment.error)}</p>}
      </section>
    </>
  );
}
