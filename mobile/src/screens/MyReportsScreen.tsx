import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, Text, View } from 'react-native';
import { ReportCard } from '../components/ReportCard';
import { Button, Card, Empty, Loading, Notice } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { STALE_TEXT } from '../hooks/useLoad';
import { usePaged } from '../hooks/usePaged';
import { isStaff } from '../lib/permissions';
import type { ScreenProps } from '../navigation/types';
import { type PendingReport, queue } from '../offline';
import { reportsService } from '../services/reports.service';
import { type Theme, useStyles } from '../theme';

export default function MyReportsScreen({ navigation }: Pick<ScreenProps<'MyReports'>, 'navigation'>) {
  const { user } = useAuth();
  const s = useStyles(styles);
  const userId = user!.id;
  const canCreate = !isStaff(user); // solo la ciudadanía levanta reportes
  const [pending, setPending] = useState<PendingReport[]>([]);

  const fetchPage = useCallback(
    (page: number) => reportsService.list({ authorId: userId, page, sortBy: 'updatedAt' }),
    [userId],
  );
  const list = usePaged(fetchPage);
  const { reload } = list;

  const loadPending = useCallback(() => queue.list(userId).then(setPending), [userId]);

  // cuando la cola cambia (p. ej. envió algo) se recargan ambas listas
  useEffect(() => {
    void loadPending();
    return queue.subscribe(() => { void loadPending(); void reload(); });
  }, [loadPending, reload]);

  const refresh = async () => {
    await queue.flush(userId).catch(() => {});
    await list.refresh();
  };

  return (
    <View style={s.screen}>
      <FlatList
        data={list.items}
        keyExtractor={(r) => r.id}
        contentContainerStyle={s.content}
        refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={refresh} />}
        onEndReached={list.more}
        ListHeaderComponent={
          <View>
            {canCreate ? <Button icon="add-circle" title="Reportar un problema" onPress={() => navigation.navigate('NewReport')} /> : null}
            <View style={{ height: 12 }} />
            <Notice text={list.stale ? STALE_TEXT : ''} tone="info" />
            <Notice text={list.error} />
            {pending.map((p) => (
              <Card key={p.clientId}>
                <Text style={s.title}>{p.title}</Text>
                <Text style={p.error ? s.failed : s.meta}>{p.error ? `Rechazado: ${p.error}` : 'Pendiente de enviar'}</Text>
                <View style={s.row}>
                  {p.error ? (
                    <Text accessibilityRole="button" style={s.action} onPress={() => void queue.retry(p.clientId).then(() => queue.flush(userId))}>Reintentar</Text>
                  ) : null}
                  <Text accessibilityRole="button" style={[s.action, s.failed]} onPress={() => void queue.remove(p.clientId)}>Descartar</Text>
                </View>
              </Card>
            ))}
          </View>
        }
        ListEmptyComponent={list.loading ? <Loading /> : list.error ? undefined : <Empty icon="location-outline" text="Todavía no tienes reportes." />}
        renderItem={({ item }) => <ReportCard report={item} onPress={() => navigation.navigate('Detail', { id: item.id })} />}
      />
    </View>
  );
}

const styles = (t: Theme) => ({
  screen: { flex: 1, backgroundColor: t.bg },
  content: { padding: 14 },
  title: { fontSize: 16, fontWeight: '700', color: t.text },
  meta: { color: t.muted, marginVertical: 4 },
  failed: { color: t.danger },
  row: { flexDirection: 'row', gap: 24 },
  action: { color: t.primary, fontWeight: '700', paddingVertical: 10 },
}) as const;
