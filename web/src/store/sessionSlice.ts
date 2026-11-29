import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { UserDto } from '@cityfix/shared';
import { ApiError, refreshSession } from '../api/client';
import { authApi } from '../api/endpoints';
import { tokenStorage } from '../api/tokenStorage';

// Redux solo guarda la sesión; los datos del servidor van en React Query.
export type SessionStatus = 'idle' | 'restoring' | 'authenticated' | 'anonymous';

export interface SessionState {
  user: UserDto | null;
  status: SessionStatus;
  error: string | null;
}

const initialState: SessionState = { user: null, status: 'idle', error: null };

export const NOT_STAFF = 'Solo operadores y administradores pueden entrar al panel.';
const isStaff = (u: UserDto) => u.role === 'ADMIN' || u.role === 'OPERATOR';

export const restoreSession = createAsyncThunk('session/restore', async () => {
  if (!tokenStorage.getRefresh() || !(await refreshSession())) return null;
  const user = await authApi.me();
  if (!isStaff(user)) {
    await authApi.logout();
    return null;
  }
  return user;
});

export const login = createAsyncThunk<UserDto, { email: string; password: string }, { rejectValue: string }>(
  'session/login',
  async ({ email, password }, { rejectWithValue }) => {
    try {
      const user = await authApi.login(email, password);
      if (!isStaff(user)) {
        await authApi.logout();
        return rejectWithValue(NOT_STAFF);
      }
      return user;
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return rejectWithValue('Correo o contraseña incorrectos.');
      if (e instanceof ApiError && e.status === 429) return rejectWithValue('Demasiados intentos. Espera unos minutos.');
      return rejectWithValue('No se pudo conectar con el servidor.');
    }
  },
);

export const logout = createAsyncThunk('session/logout', () => authApi.logout());

const sessionSlice = createSlice({
  name: 'session',
  initialState,
  reducers: {
    sessionExpired(state, action: PayloadAction<string | undefined>) {
      state.user = null;
      state.status = 'anonymous';
      state.error = action.payload ?? 'Tu sesión expiró. Vuelve a iniciar sesión.';
    },
  },
  extraReducers: (b) => {
    b.addCase(restoreSession.pending, (s) => {
      s.status = 'restoring';
    })
      .addCase(restoreSession.fulfilled, (s, a) => {
        s.user = a.payload;
        s.status = a.payload ? 'authenticated' : 'anonymous';
      })
      .addCase(restoreSession.rejected, (s) => {
        s.user = null;
        s.status = 'anonymous';
      })
      .addCase(login.pending, (s) => {
        s.error = null;
      })
      .addCase(login.fulfilled, (s, a) => {
        s.user = a.payload;
        s.status = 'authenticated';
        s.error = null;
      })
      .addCase(login.rejected, (s, a) => {
        s.error = a.payload ?? 'Error al iniciar sesión.';
      })
      .addCase(logout.fulfilled, (s) => {
        s.user = null;
        s.status = 'anonymous';
        s.error = null;
      });
  },
});

export const { sessionExpired } = sessionSlice.actions;
export const sessionReducer = sessionSlice.reducer;
