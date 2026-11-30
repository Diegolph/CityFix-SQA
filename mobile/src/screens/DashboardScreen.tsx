import React, { useCallback } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { ReportCard } from '../components/ReportCard';
import { Card, Empty, Loading, Notice, SectionTitle, Stat } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { STALE_TEXT, useLoad } from '../hooks/useLoad';
import { ROLE_LABEL, STATUS, STATUSES } from '../lib/format';
import type { ScreenProps, TabParamList } from '../navigation/types';
import { reportsService, staffService } from '../services/reports.service';
import { type Theme, useStyles } from '../theme';

export default function DashboardScreen({ navigation }: Pick<ScreenProps<'Tabs'>, 'navigation'>) {
  const { user } = useAuth();
  const s = useStyles(styles);
  const userId = user?.id;

  const load = useCallback(async () => {
    const [status, categories, mine, recent] = await Promise.all([
      staffService.statsByStatus(),
      staffService.statsByCategory(),
      reportsService.list({ assigneeId: userId, limit: 5, sortBy: 'updatedAt' }),
      reportsService.list({ limit: 5, sortBy: 'createdAt' }),
    ]);
    return {
      data: { stats: status.data, categories: categories.data, mine: mine.data.data, recent: recent.data.data },
      stale: status.stale || categories.stale || mine.stale || recent.stale,
    };
  }, [userId]);
  const { data, stale, error, loading, refresh, refreshing } = useLoad(load);

  const openList = (params: NonNullable<TabParamList['Reports']>) =>
    navigation.navigate('Tabs', { screen: 'Reports', params: { ...params, at: Date.now() } });
  const max = Math.max(1, ...(data?.categories ?? []).map((c) => c.count));

  return (
    <ScrollView
      style={s.screen}
      contentContainerStyle={s.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
    >
      <Text style={s.hello}>{user?.name}</Text>
      <Text style={s.role}>{user ? ROLE_LABEL[user.role] : ''}</Text>
      <Notice text={stale ? STALE_TEXT : ''} tone="info" />
      <Notice text={error} />
      {loading ? <Loading /> : null}

      {data ? (
        <>
          <View style={s.grid}>
            <Stat label="Total" value={data.stats.total} />
            {STATUSES.map((k) => (
              <Stat key={k} label={STATUS[k].label} value={data.stats.byStatus[k] ?? 0} color={STATUS[k].color} onPress={() => openList({ status: k })} />
            ))}
            <Stat label="Sin asignar" value={data.stats.unassigned} onPress={() => openList({ assigneeId: 'none' })} />
          </View>

          <SectionTitle>Por categoría</SectionTitle>
          <Card>
            {data.categories.map((c) => (
              <Pressable key={c.id} accessibilityRole="button" accessibilityLabel={`${c.name}: ${c.count}`} style={s.barRow} onPress={() => openList({ categoryId: c.id })}>
                <Text style={s.barName} numberOfLines={1}>{c.name}</Text>
                <View style={s.track}>
                  <View style={[s.fill, { width: `${(c.count / max) * 100}%` }]} />
                </View>
                <Text style={s.barCount}>{c.count}</Text>
              </Pressable>
            ))}
          </Card>

          <SectionTitle>Asignados a mí</SectionTitle>
          {data.mine.length === 0 ? <Empty icon="checkmark-done-outline" text="No tienes reportes asignados." /> : null}
          {data.mine.map((r) => <ReportCard key={r.id} staff report={r} onPress={() => navigation.navigate('Detail', { id: r.id })} />)}

          <SectionTitle>Recientes</SectionTitle>
          {data.recent.map((r) => <ReportCard key={r.id} staff report={r} onPress={() => navigation.navigate('Detail', { id: r.id })} />)}
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = (t: Theme) => ({
  screen: { flex: 1, backgroundColor: t.bg },
  content: { padding: 14, paddingBottom: 30 },
  hello: { color: t.text, fontSize: 22, fontWeight: '800' },
  role: { color: t.muted, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 36 },
  barName: { color: t.text, width: 110 },
  track: { flex: 1, height: 8, borderRadius: 4, backgroundColor: t.raised, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: t.primary },
  barCount: { color: t.muted, width: 34, textAlign: 'right' },
}) as const;
