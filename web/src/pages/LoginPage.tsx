import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useAppDispatch, useAppSelector } from '../store';
import { homeFor, login } from '../store/sessionSlice';

export function LoginPage() {
  useDocumentTitle('Iniciar sesión');
  const dispatch = useAppDispatch();
  const { status, error, user } = useAppSelector((s) => s.session);
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (status === 'authenticated') {
    // Si `from` es de una sección que no le toca, RequireRole lo vuelve a mandar a su inicio.
    const from = (location.state as { from?: string } | null)?.from;
    return <Navigate to={from ?? homeFor(user)} replace />;
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await dispatch(login({ email, password }));
    setSubmitting(false);
  };

  return (
    <div className="center-screen">
      <form className="card login-card" onSubmit={onSubmit}>
        <h1>CityFix</h1>
        <p className="muted">Reportes urbanos de Oaxaca</p>
        <label>
          Correo
          <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          Contraseña
          <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn btn-primary" type="submit" disabled={submitting}>
          {submitting ? 'Entrando…' : 'Iniciar sesión'}
        </button>
        <p className="small center">¿No tienes cuenta? <Link to="/registro">Regístrate para reportar</Link></p>
      </form>
    </div>
  );
}
