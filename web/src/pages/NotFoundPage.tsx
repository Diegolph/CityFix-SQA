import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useAppSelector } from '../store';
import { homeFor, isStaff } from '../store/sessionSlice';

export function NotFoundPage() {
  useDocumentTitle('Página no encontrada');
  const { status, user } = useAppSelector((s) => s.session);
  const authenticated = status === 'authenticated' && user !== null;
  const to = authenticated ? homeFor(user) : '/login';
  const label = authenticated ? (isStaff(user) ? 'Ir al dashboard' : 'Ir a mis reportes') : 'Ir a iniciar sesión';

  return (
    <div className="center-screen">
      <div className="card">
        <h1>Página no encontrada</h1>
        <Link to={to}>{label}</Link>
      </div>
    </div>
  );
}
