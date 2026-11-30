import React, { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Text, View } from 'react-native';
import { Card, Empty, Field, Loading, Notice, Select, Button } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { errorMessage, ROLE_LABEL } from '../lib/format';
import { staffService } from '../services/reports.service';
import { type Theme, useStyles } from '../theme';
import type { Role, User } from '../types';

const ROLES: Role[] = ['CITIZEN', 'OPERATOR', 'ADMIN'];

export default function UsersScreen() {
  const s = useStyles(styles);
  const { user: me } = useAuth();
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState({ current: 0, total: 1 });
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (n: number) => {
    try {
      const res = await staffService.users({ q: search.trim(), role, page: n });
      setUsers((prev) => (n === 1 ? res.data : [...prev, ...res.data]));
      setPage({ current: res.meta.page, total: res.meta.totalPages });
      setError('');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [search, role]);

  useEffect(() => {
    const timer = setTimeout(() => void load(1), 350);
    return () => clearTimeout(timer);
  }, [load]);

  const change = (u: User, next: Role) =>
    Alert.alert(
      'Cambiar rol',
      `${u.name} pasará a ${ROLE_LABEL[next]} y se cerrarán sus sesiones.${next === 'CITIZEN' ? ' Sus reportes asignados quedarán sin responsable.' : ''}`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Cambiar',
          onPress: () => void staffService.updateRole(u.id, next)
            .then((updated) => { setUsers((prev) => prev.map((x) => (x.id === updated.id ? updated : x))); setError(''); })
            .catch((e) => setError(errorMessage(e))),
        },
      ],
    );

  return (
    <FlatList
      style={s.screen}
      contentContainerStyle={{ padding: 14 }}
      keyboardShouldPersistTaps="handled"
      data={users}
      keyExtractor={(u) => u.id}
      ListHeaderComponent={
        <View>
          <Field placeholder="Buscar por nombre o correo" value={search} onChangeText={setSearch} autoCapitalize="none" />
          <Select label="Filtrar por rol" value={role} onChange={setRole}
            options={[{ value: '', label: 'Todos los roles' }, ...ROLES.map((r) => ({ value: r, label: ROLE_LABEL[r] }))]} />
          <Notice text={error} />
        </View>
      }
      ListEmptyComponent={loading ? <Loading /> : <Empty icon="people-outline" text="Sin usuarios." />}
      ListFooterComponent={page.current < page.total ? <Button variant="secondary" title="Cargar más" onPress={() => void load(page.current + 1)} /> : undefined}
      renderItem={({ item }) => (
        <Card>
          <Text style={s.name}>{item.name}{item.id === me?.id ? ' (tú)' : ''}</Text>
          <Text style={s.meta}>{item.email}</Text>
          <Select label={`Rol de ${item.name}`} value={item.role} disabled={item.id === me?.id}
            options={ROLES.map((r) => ({ value: r, label: ROLE_LABEL[r] }))}
            onChange={(v) => change(item, v as Role)} />
        </Card>
      )}
    />
  );
}

const styles = (t: Theme) => ({
  screen: { flex: 1, backgroundColor: t.bg },
  name: { color: t.text, fontSize: 16, fontWeight: '700' },
  meta: { color: t.muted, marginBottom: 8 },
}) as const;
