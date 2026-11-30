import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Badge, Button, colors, formatDate, Notice } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import type { ScreenProps } from '../navigation/types';
import { type PendingReport, queue } from '../offline';
import { reportsService } from '../services/reports.service';
import type { Report } from '../types';

export default function HomeScreen({ navigation }: ScreenProps<'Home'>) {
  const { user, logout } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [pending, setPending] = useState<PendingReport[]>([]);
  const [page, setPage] = useState({ current: 1, total: 1 });
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const userId = user!.id;

  const loadPending = useCallback(() => queue.list(userId).then(setPending), [userId]);

  const load = useCallback(async (n = 1) => {
    try {
      const { data, stale } = await reportsService.mine(userId, n);
      setReports((prev) => (n === 1 ? data.data : [...prev, ...data.data]));
      setPage({ current: data.meta.page, total: data.meta.totalPages });
      setNotice(stale ? 'Sin conexión: mostrando la última copia guardada.' : '');
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudieron cargar los reportes');
    }
  }, [userId]);

  useFocusEffect(useCallback(() => { void load(); void loadPending(); }, [load, loadPending]));

  // cuando la cola envía algo, se recarga la lista
  useEffect(() => queue.subscribe(() => { void loadPending(); void load(); }), [load, loadPending]);

  const refresh = async () => {
    setRefreshing(true);
    await queue.flush(userId).catch(() => {});
    await load();
    setRefreshing(false);
  };

  return (
    <View style={s.container}>
      <FlatList
        data={reports}
        keyExtractor={(r) => r.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
        contentContainerStyle={s.list}
        onEndReached={() => { if (page.current < page.total) void load(page.current + 1); }}
        ListHeaderComponent={
          <View>
            <Text style={s.hello}>Hola, {user!.name}</Text>
            <Button title="Reportar un problema" onPress={() => navigation.navigate('NewReport')} />
            <Button title="Ver mapa" variant="secondary" onPress={() => navigation.navigate('Map')} />
            <View style={{ height: 12 }} />
            <Notice text={notice} tone="info" />
            <Notice text={error} />
            {pending.map((p) => (
              <View key={p.clientId} style={[s.card, s.pending]}>
                <Text style={s.title}>{p.title}</Text>
                <Text style={s.meta}>{p.error ? `Rechazado: ${p.error}` : 'Pendiente de enviar'}</Text>
                <View style={s.row}>
                  {p.error ? (
                    <Text style={s.action} onPress={() => queue.retry(p.clientId).then(() => queue.flush(userId))}>Reintentar</Text>
                  ) : null}
                  <Text style={[s.action, { color: colors.danger }]} onPress={() => queue.remove(p.clientId)}>Descartar</Text>
                </View>
              </View>
            ))}
          </View>
        }
        ListEmptyComponent={error ? undefined : <Text style={s.empty}>Todavía no tienes reportes.</Text>}
        ListFooterComponent={<Button title="Cerrar sesión" variant="danger" onPress={() => void logout()} />}
        renderItem={({ item }) => (
          <TouchableOpacity style={s.card} onPress={() => navigation.navigate('Detail', { id: item.id })}>
            <Text style={s.title}>{item.title}</Text>
            <Text style={s.meta}>{item.category.name} · {formatDate(item.createdAt)} · {item.commentsCount} comentarios</Text>
            <Badge status={item.status} />
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  list: { padding: 16 },
  hello: { fontSize: 20, fontWeight: '700', color: colors.text },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
  pending: { borderStyle: 'dashed', borderColor: '#d97706' },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  meta: { color: colors.muted, marginVertical: 6 },
  row: { flexDirection: 'row', gap: 20 },
  action: { color: colors.primary, fontWeight: '700', paddingVertical: 4 },
  empty: { textAlign: 'center', color: colors.muted, marginVertical: 24 },
});
