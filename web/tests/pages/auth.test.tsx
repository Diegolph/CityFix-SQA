import { describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoginPage } from '../../src/pages/LoginPage';
import { RegisterPage } from '../../src/pages/RegisterPage';
import { ADMIN, CITIZEN, apiError, mockApi, ok, renderPage } from '../utils';

const auth = (u: typeof ADMIN) => ok({ user: u, accessToken: 'a', refreshToken: 'r'.repeat(30) });

describe('LoginPage', () => {
  it('el personal entra al panel', async () => {
    const api = mockApi({ 'POST /auth/login': auth(ADMIN) });
    renderPage(<LoginPage />, { path: '/login', as: null });
    await userEvent.type(screen.getByLabelText('Correo'), 'admin@t.local');
    await userEvent.type(screen.getByLabelText('Contraseña'), 'secreta');
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
    expect(await screen.findByTestId('location')).toHaveTextContent(/^\/$/);
    expect(api.find('POST', '/auth/login')[0]!.body).toEqual({ email: 'admin@t.local', password: 'secreta' });
  });

  it('el ciudadano va a sus reportes', async () => {
    mockApi({ 'POST /auth/login': auth(CITIZEN) });
    renderPage(<LoginPage />, { path: '/login', as: null });
    await userEvent.type(screen.getByLabelText('Correo'), 'ana@t.local');
    await userEvent.type(screen.getByLabelText('Contraseña'), 'x');
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
    expect(await screen.findByTestId('location')).toHaveTextContent('/mis-reportes');
  });

  it('muestra el error de credenciales y el enlace a registro', async () => {
    mockApi({ 'POST /auth/login': apiError(401, 'UNAUTHORIZED') });
    renderPage(<LoginPage />, { path: '/login', as: null });
    await userEvent.type(screen.getByLabelText('Correo'), 'a@t.local');
    await userEvent.type(screen.getByLabelText('Contraseña'), 'mal');
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Correo o contraseña incorrectos.');
    expect(screen.getByRole('link', { name: /Regístrate/ })).toHaveAttribute('href', '/registro');
  });

  it('con sesión activa redirige a donde iba', () => {
    renderPage(<LoginPage />, { path: '/login', as: ADMIN });
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/$/);
  });
});

describe('RegisterPage', () => {
  it('valida los campos antes de enviar', async () => {
    const api = mockApi({});
    renderPage(<RegisterPage />, { path: '/registro', as: null });
    await userEvent.type(screen.getByLabelText(/^Correo/), 'no-es-correo');
    await userEvent.type(screen.getByLabelText(/^Contraseña/), 'corta');
    await userEvent.type(screen.getByLabelText(/^Confirmar/), 'otra');
    await userEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    expect(screen.getByText('Escribe tu nombre (2 a 80 caracteres).')).toBeInTheDocument();
    expect(screen.getByText('Escribe un correo válido.')).toBeInTheDocument();
    expect(screen.getByText('La contraseña debe tener entre 8 y 72 caracteres.')).toBeInTheDocument();
    expect(screen.getByText('Las contraseñas no coinciden.')).toBeInTheDocument();
    expect(screen.getByLabelText(/^Nombre/)).toHaveAttribute('aria-invalid', 'true');
    expect(api.calls).toHaveLength(0);
  });

  it('crea la cuenta y lleva a sus reportes', async () => {
    const api = mockApi({ 'POST /auth/register': { status: 201, body: { user: CITIZEN, accessToken: 'a', refreshToken: 'r'.repeat(30) } } });
    renderPage(<RegisterPage />, { path: '/registro', as: null });
    await userEvent.type(screen.getByLabelText(/^Nombre/), 'Ana López');
    await userEvent.type(screen.getByLabelText(/^Correo/), 'ana@t.local');
    await userEvent.type(screen.getByLabelText(/^Contraseña/), 'Password123');
    await userEvent.type(screen.getByLabelText(/^Confirmar/), 'Password123');
    await userEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    expect(await screen.findByTestId('location')).toHaveTextContent('/mis-reportes');
    expect(api.find('POST', '/auth/register')[0]!.body).toEqual({ name: 'Ana López', email: 'ana@t.local', password: 'Password123' });
  });

  it('avisa si el correo ya existe', async () => {
    mockApi({ 'POST /auth/register': apiError(409, 'CONFLICT') });
    renderPage(<RegisterPage />, { path: '/registro', as: null });
    await userEvent.type(screen.getByLabelText(/^Nombre/), 'Ana');
    await userEvent.type(screen.getByLabelText(/^Correo/), 'ana@t.local');
    await userEvent.type(screen.getByLabelText(/^Contraseña/), 'Password123');
    await userEvent.type(screen.getByLabelText(/^Confirmar/), 'Password123');
    await userEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Ese correo ya está registrado.'));
  });

  it('con sesión activa no muestra el formulario', () => {
    renderPage(<RegisterPage />, { path: '/registro', as: CITIZEN });
    expect(screen.getByTestId('location')).toHaveTextContent('/mis-reportes');
  });
});
