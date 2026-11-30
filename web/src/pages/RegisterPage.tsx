import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { registerSchema } from '@cityfix/shared';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useAppDispatch, useAppSelector } from '../store';
import { homeFor, register } from '../store/sessionSlice';

type Field = 'name' | 'email' | 'password' | 'confirm';

const MESSAGES: Record<Exclude<Field, 'confirm'>, string> = {
  name: 'Escribe tu nombre (2 a 80 caracteres).',
  email: 'Escribe un correo válido.',
  password: 'La contraseña debe tener entre 8 y 72 caracteres.',
};

export function RegisterPage() {
  useDocumentTitle('Crear cuenta');
  const dispatch = useAppDispatch();
  const { status, error, user } = useAppSelector((s) => s.session);
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [submitting, setSubmitting] = useState(false);

  if (status === 'authenticated') return <Navigate to={homeFor(user)} replace />;

  const set = (k: Field) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = registerSchema.safeParse(form);
    const next: Partial<Record<Field, string>> = {};
    if (!parsed.success) {
      for (const k of Object.keys(parsed.error.flatten().fieldErrors) as (keyof typeof MESSAGES)[]) next[k] = MESSAGES[k];
    }
    if (form.password !== form.confirm) next.confirm = 'Las contraseñas no coinciden.';
    setErrors(next);
    if (!parsed.success || next.confirm) return;
    setSubmitting(true);
    await dispatch(register(parsed.data));
    setSubmitting(false);
  };

  const input = (k: Field, label: string, type: string, autoComplete: string) => (
    <label>
      {label}
      <input
        type={type} autoComplete={autoComplete} value={form[k]} onChange={set(k)}
        aria-invalid={!!errors[k]} aria-describedby={errors[k] ? `${k}-error` : undefined}
      />
      {errors[k] && <span id={`${k}-error`} className="error small">{errors[k]}</span>}
    </label>
  );

  return (
    <div className="center-screen">
      <form className="card login-card" onSubmit={onSubmit} noValidate>
        <h1>Crear cuenta</h1>
        <p className="muted">Reporta baches, luminarias y más en tu colonia.</p>
        {input('name', 'Nombre', 'text', 'name')}
        {input('email', 'Correo', 'email', 'email')}
        {input('password', 'Contraseña', 'password', 'new-password')}
        {input('confirm', 'Confirmar contraseña', 'password', 'new-password')}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn btn-primary" type="submit" disabled={submitting}>
          {submitting ? 'Creando cuenta…' : 'Crear cuenta'}
        </button>
        <p className="small center">¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link></p>
      </form>
    </div>
  );
}
