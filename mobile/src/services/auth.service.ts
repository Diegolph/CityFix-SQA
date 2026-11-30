import type { User } from '../types';
import { api } from './api';
import { tokenStore } from './tokenStorage';

interface AuthResponse { user: User; accessToken: string; refreshToken: string }

async function start(path: string, body: object): Promise<User> {
  const res = await api.request<AuthResponse>(path, { method: 'POST', body, auth: false });
  await tokenStore.save(res.accessToken, res.refreshToken);
  return res.user;
}

export const authService = {
  login: (email: string, password: string) => start('/auth/login', { email: email.trim(), password }),
  register: (name: string, email: string, password: string) =>
    start('/auth/register', { name: name.trim(), email: email.trim(), password }),
  me: () => api.request<User>('/auth/me'),
  async logout() {
    const refreshToken = await tokenStore.getRefresh();
    await tokenStore.clear(); // primero local: salir funciona aunque no haya red
    if (refreshToken) {
      await api.request('/auth/logout', { method: 'POST', body: { refreshToken }, auth: false }).catch(() => {});
    }
  },
};
