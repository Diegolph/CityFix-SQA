import { useEffect, useState } from 'react';
import { ROLES, type Role } from '@cityfix/shared';
import { Pagination } from '../components/Pagination';
import { useUpdateRole, useUsers } from '../hooks/queries';
import { ROLE_LABEL, errorMessage, formatDate } from '../lib/format';
import { useCurrentUser } from '../lib/permissions';

export function UsersPage() {
  const me = useCurrentUser();
  const [role, setRole] = useState<Role | ''>('');
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const users = useUsers({ role: role || undefined, q: q || undefined, page, limit: 20 });
  const updateRole = useUpdateRole();

  useEffect(() => {
    const t = setTimeout(() => { setQ(search.trim()); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const onRole = (id: string, name: string, next: Role) => {
    if (!confirm(`¿Cambiar a ${name} a ${ROLE_LABEL[next]}? Tendrá que volver a iniciar sesión.`)) return;
    updateRole.mutate({ id, role: next });
  };

  return (
    <>
      <header className="page-header">
        <h1>Usuarios</h1>
        {users.data && <span className="muted">{users.data.meta.total} usuarios</span>}
      </header>
      <p className="muted small">
        Convierte a un ciudadano en <strong>Operador</strong> para poder asignarle reportes. Al cambiar el rol se cierran sus sesiones.
      </p>

      <div className="filters filters-2 card">
        <input type="search" placeholder="Buscar por nombre o correo" aria-label="Buscar usuario" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="Rol" value={role} onChange={(e) => { setRole(e.target.value as Role | ''); setPage(1); }}>
          <option value="">Todos los roles</option>
          {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
        </select>
      </div>
      {updateRole.isError && <p className="error">{errorMessage(updateRole.error)}</p>}

      <div className="card table-wrap">
        <table>
          <thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Alta</th></tr></thead>
          <tbody>
            {users.isLoading && <tr><td colSpan={4} className="muted">Cargando…</td></tr>}
            {users.data?.data.length === 0 && <tr><td colSpan={4} className="muted">Sin resultados.</td></tr>}
            {users.data?.data.map((u) => (
              <tr key={u.id}>
                <td>{u.name}{u.id === me?.id && <span className="muted small"> (tú)</span>}</td>
                <td>{u.email}</td>
                <td>
                  <select
                    aria-label={`Rol de ${u.name}`}
                    value={u.role}
                    disabled={u.id === me?.id || updateRole.isPending}
                    onChange={(e) => onRole(u.id, u.name, e.target.value as Role)}
                  >
                    {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                  </select>
                </td>
                <td className="nowrap">{formatDate(u.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {users.data && <Pagination meta={users.data.meta} onChange={setPage} />}
    </>
  );
}
