import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { ReportCard } from '../components/ReportCard';
import { Chip, ChipRow, Empty, Field, Loading, Notice, Select } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { STALE_TEXT } from '../hooks/useLoad';
import { usePaged } from '../hooks/usePaged';
import { STATUS, STATUSES } from '../lib/format';
import type { ScreenProps, TabParamList } from '../navigation/types';
import { reportsService } from '../services/reports.service';
import { type Theme, useStyles } from '../theme';
import type { Category, ReportStatus } from '../types';

type Props = Pick<ScreenProps<'Tabs'>, 'navigation'> & { route: { params?: TabParamList['Reports'] } };

export default function ReportsScreen({ navigation, route }: Props) {
  const { user } = useAuth();
  const s = useStyles(styles);
  const [status, setStatus] = useState<ReportStatus | ''>('');
  const [categoryId, setCategoryId] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);

  // los indicadores del panel abren esta lista ya filtrada
  const params = route.params;
  useEffect(() => {
    if (!params) return;
    setStatus((params.status as ReportStatus) ?? '');
    setAssigneeId(params.assigneeId ?? '');
    setCategoryId(params.categoryId ?? '');
  }, [params]);

  useEffect(() => {
    reportsService.categories().then(({ data }) => setCategories(data)).catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setQ(search.trim()), 350);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchPage = useCallback(
    (page: number) => reportsService.list({ page, status, categoryId, assigneeId, q }),
    [status, categoryId, assigneeId, q],
  );
  const list = usePaged(fetchPage);

  return (
    <View style={s.screen}>
      <FlatList
        data={list.items}
        keyExtractor={(r) => r.id}
        contentContainerStyle={s.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={list.refresh} />}
        onEndReached={list.more}
        ListHeaderComponent={
          <View>
            <Field placeholder="Buscar por título o descripción" value={search} onChangeText={setSearch} />
            <ChipRow>
              {STATUSES.map((k) => (
                <Chip key={k} label={STATUS[k].label} color={STATUS[k].color} selected={status === k} onPress={() => setStatus(status === k ? '' : k)} />
              ))}
            </ChipRow>
            <ChipRow>
              <Select compact label="Categoría" value={categoryId} onChange={setCategoryId}
                options={[{ value: '', label: 'Todas las categorías' }, ...categories.map((c) => ({ value: c.id, label: c.name }))]} />
              <Select compact label="Responsable" value={assigneeId} onChange={setAssigneeId}
                options={[{ value: '', label: 'Cualquier responsable' }, { value: 'none', label: 'Sin asignar' }, { value: user!.id, label: 'Asignados a mí' }]} />
            </ChipRow>
            <Notice text={list.stale ? STALE_TEXT : ''} tone="info" />
            <Notice text={list.error} />
          </View>
        }
        ListEmptyComponent={list.loading ? <Loading /> : list.error ? undefined : <Empty text="Sin resultados con estos filtros." />}
        renderItem={({ item }) => <ReportCard staff report={item} onPress={() => navigation.navigate('Detail', { id: item.id })} />}
      />
    </View>
  );
}

const styles = (t: Theme) => ({
  screen: { flex: 1, backgroundColor: t.bg },
  content: { padding: 14 },
}) as const;
