import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { RegisterDto, UserDto } from '@cityfix/shared';
import { ApiError, refreshSession } from '../api/client';
import { authApi } from '../api/endpoints';
import { tokenStorage } from '../api/tokenStorage';

// Redux solo guarda la sesión; los datos del servidor van en React Query.
export type SessionStatus = 'idle' | 'restoring' | 'authenticated' | 'anonymous';

export interface SessionState {
  user: UserDto | null;
  status: SessionStatus;
  error: string | null;
  /** true tras cerrar sesión a propósito: el siguiente login va a su inicio, no a la página del usuario anterior. */
  loggedOut: boolean;
}

const initialState: SessionState = { user: null, status: 'idle', error: null, loggedOut: false };

export const isStaff = (u: UserDto | null) => u?.role === 'ADMIN' || u?.role === 'OPERATOR';
/** A dónde va cada quien al entrar: el personal al panel, el ciudadano a sus reportes. */
export const homeFor = (u: UserDto | null) => (isStaff(u) ? '/' : '/mis-reportes');

export const restoreSession = createAsyncThunk('session/restore', async () => {
  if (!tokenStorage.getRefresh() || !(await refreshSession())) return null;
  return authApi.me();
});

function authErrorMessage(e: unknown): string {
  if (e instanceof ApiError && e.status === 401) return 'Correo o contraseña incorrectos.';
  if (e instanceof ApiError && e.status === 409) return 'Ese correo ya está registrado.';
  if (e instanceof ApiError && e.status === 429) return 'Demasiados intentos. Espera unos minutos.';
  if (e instanceof ApiError && e.status === 400) return 'Revisa los datos del formulario.';
  return 'No se pudo conectar con el servidor.';
}

export const login = createAsyncThunk<UserDto, { email: string; password: string }, { rejectValue: string }>(
  'session/login',
  async ({ email, password }, { rejectWithValue }) => {
    try {
      return await authApi.login(email, password);
    } catch (e) {
      return rejectWithValue(authErrorMessage(e));
    }
  },
);

export const register = createAsyncThunk<UserDto, RegisterDto, { rejectValue: string }>(
  'session/register',
  async (dto, { rejectWithValue }) => {
    try {
      return await authApi.register(dto);
    } catch (e) {
      return rejectWithValue(authErrorMessage(e));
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
      state.loggedOut = false;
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
        s.loggedOut = false;
      })
      .addCase(login.rejected, (s, a) => {
        s.error = a.payload ?? 'Error al iniciar sesión.';
      })
      .addCase(register.pending, (s) => {
        s.error = null;
      })
      .addCase(register.fulfilled, (s, a) => {
        s.user = a.payload;
        s.status = 'authenticated';
        s.error = null;
        s.loggedOut = false;
      })
      .addCase(register.rejected, (s, a) => {
        s.error = a.payload ?? 'Error al crear la cuenta.';
      })
      .addCase(logout.fulfilled, (s) => {
        s.user = null;
        s.status = 'anonymous';
        s.error = null;
        s.loggedOut = true;
      });
  },
});

export const { sessionExpired } = sessionSlice.actions;
export const sessionReducer = sessionSlice.reducer;
