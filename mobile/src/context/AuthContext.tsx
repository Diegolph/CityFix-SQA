import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { queue } from '../offline';
import { clearCache } from '../offline/cache';
import { onSessionExpired } from '../services/api';
import { authService } from '../services/auth.service';
import { SESSION_USER_KEY } from '../services/session';
import { tokenStore } from '../services/tokenStorage';
import type { User } from '../types';

interface Auth {
  user: User | null;
  ready: boolean;
  login(email: string, password: string): Promise<void>;
  register(name: string, email: string, password: string): Promise<void>;
  logout(): Promise<void>;
}

const Ctx = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  const keep = useCallback(async (u: User) => {
    await AsyncStorage.setItem(SESSION_USER_KEY, JSON.stringify(u));
    setUser(u);
  }, []);

  const drop = useCallback(async () => {
    await AsyncStorage.removeItem(SESSION_USER_KEY);
    await clearCache();
    setUser(null);
  }, []);

  // restaura la sesión; sin red se usa el usuario guardado
  useEffect(() => {
    onSessionExpired(() => void drop());
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(SESSION_USER_KEY);
        if (saved && (await tokenStore.getRefresh())) {
          setUser(JSON.parse(saved));
          // si cerró sesión mientras respondía, no se vuelve a entrar
          authService.me().then(async (me) => { if (await tokenStore.getRefresh()) await keep(me); }).catch(() => {});
        }
      } finally {
        setReady(true);
      }
    })();
  }, [drop, keep]);

  // envía la cola pendiente al recuperar la red o volver a la app
  useEffect(() => {
    if (!user) return;
    const sync = () => void queue.flush(user.id).catch(() => {});
    sync();
    const net = NetInfo.addEventListener((s) => { if (s.isConnected) sync(); });
    const app = AppState.addEventListener('change', (s) => { if (s === 'active') sync(); });
    return () => { net(); app.remove(); };
  }, [user]);

  const value = useMemo<Auth>(() => ({
    user,
    ready,
    login: async (email, password) => keep(await authService.login(email, password)),
    register: async (name, email, password) => keep(await authService.register(name, email, password)),
    logout: async () => { await authService.logout(); await drop(); },
  }), [user, ready, keep, drop]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth fuera de AuthProvider');
  return ctx;
}
