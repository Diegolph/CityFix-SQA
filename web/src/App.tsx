import { lazy, useEffect } from 'react';
import { Route, Routes } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { setOnSessionExpired } from './api/client';
import { CitizenLayout } from './components/CitizenLayout';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { RequireRole } from './components/RequireRole';
import { CategoriesPage } from './pages/CategoriesPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { RegisterPage } from './pages/RegisterPage';
import { MyReportsPage } from './pages/citizen/MyReportsPage';
import { ReportsPage } from './pages/ReportsPage';
import { UsersPage } from './pages/UsersPage';
import { useAppDispatch, useAppSelector } from './store';
import { restoreSession, sessionExpired } from './store/sessionSlice';

// Las vistas con mapa se descargan al entrar: Leaflet no pesa en el login.
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const CitizenReportPage = lazy(() => import('./pages/citizen/CitizenReportPage').then((m) => ({ default: m.CitizenReportPage })));
const CityMapPage = lazy(() => import('./pages/citizen/CityMapPage').then((m) => ({ default: m.CityMapPage })));
const MapPage = lazy(() => import('./pages/MapPage').then((m) => ({ default: m.MapPage })));
const NewReportPage = lazy(() => import('./pages/citizen/NewReportPage').then((m) => ({ default: m.NewReportPage })));
const ReportDetailPage = lazy(() => import('./pages/ReportDetailPage').then((m) => ({ default: m.ReportDetailPage })));

export function App() {
  const dispatch = useAppDispatch();
  const qc = useQueryClient();
  const status = useAppSelector((s) => s.session.status);

  useEffect(() => {
    setOnSessionExpired(() => dispatch(sessionExpired()));
    void dispatch(restoreSession());
  }, [dispatch]);

  // Al salir, no dejar datos de la sesión anterior en caché.
  useEffect(() => {
    if (status === 'anonymous') qc.clear();
  }, [status, qc]);

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/registro" element={<RegisterPage />} />

      {/* Ciudadanos (y cualquier usuario con sesión): levantar y seguir sus reportes. */}
      <Route path="mis-reportes" element={<ProtectedRoute><CitizenLayout /></ProtectedRoute>}>
        <Route index element={<MyReportsPage />} />
        <Route path="nuevo" element={<RequireRole roles={['CITIZEN']} redirectTo="/"><NewReportPage /></RequireRole>} />
        <Route path="mapa" element={<CityMapPage />} />
        <Route path=":id" element={<CitizenReportPage />} />
      </Route>

      {/* Panel del municipio: operadores y administradores. */}
      <Route element={<ProtectedRoute><RequireRole roles={['ADMIN', 'OPERATOR']} redirectTo="/mis-reportes"><Layout /></RequireRole></ProtectedRoute>}>
        <Route index element={<DashboardPage />} />
        <Route path="mapa" element={<MapPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="reports/:id" element={<ReportDetailPage />} />
        <Route path="categories" element={<RequireRole roles={['ADMIN']}><CategoriesPage /></RequireRole>} />
        <Route path="users" element={<RequireRole roles={['ADMIN']}><UsersPage /></RequireRole>} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
