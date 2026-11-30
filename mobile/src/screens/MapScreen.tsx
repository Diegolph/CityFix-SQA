import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import MapView, { Marker } from 'react-native-maps';
import { AppMap } from '../components/AppMap';
import { StaffActions } from '../components/StaffActions';
import { Badge, Button, Chip, ChipRow, Notice, Select } from '../components/ui';
import { DEFAULT_REGION } from '../config';
import { useAuth } from '../context/AuthContext';
import { useBoundaries } from '../hooks/useBoundaries';
import { STALE_TEXT, useLoad } from '../hooks/useLoad';
import { STATUS, STATUSES, statusOf } from '../lib/format';
import { contains, municipalityOf, regionOf } from '../lib/geo';
import { ageLabel, countByStatus, filterReports, hasPoint, summarize } from '../lib/mapData';
import { isStaff } from '../lib/permissions';
import type { ScreenProps } from '../navigation/types';
import { reportsService } from '../services/reports.service';
import { type Theme, useStyles, useTheme } from '../theme';
import type { MapReport, Report, ReportStatus } from '../types';

export default function MapScreen({ navigation }: Pick<ScreenProps<'Tabs'>, 'navigation'>) {
  const { user } = useAuth();
  const staff = isStaff(user);
  const s = useStyles(styles);
  const t = useTheme();
  const map = useRef<MapView>(null);
  const boundaries = useBoundaries();
  const [status, setStatus] = useState<ReportStatus | ''>('');
  const [categoryId, setCategoryId] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [municipality, setMunicipality] = useState('');
  const [onlyMine, setOnlyMine] = useState(false);
  const [selectedId, setSelectedId] = useState('');
  const [updated, setUpdated] = useState<Record<string, Report>>({});

  const load = useCallback(async () => {
    const result = await reportsService.map();
    setUpdated({});
    return result;
  }, []);
  const { data, stale, error, loading, reload } = useLoad(load);

  const all = useMemo(
    () => (data ?? []).map((r) => (updated[r.id] ?? r) as Report).filter(hasPoint),
    [data, updated],
  );

  // opciones tomadas de los propios datos, así el operador no necesita permisos extra
  const categories = useMemo(() => unique(all.map((r) => r.category)), [all]);
  const assignees = useMemo(() => unique(all.flatMap((r) => (r.assignee && r.assignee.id !== user?.id ? [r.assignee] : []))), [all, user]);

  const base = useMemo(() => {
    const area = boundaries.municipalities?.features.find((f) => f.properties.name === municipality);
    return filterReports(all, {
      categoryId, assigneeId, authorId: onlyMine ? user?.id : undefined,
    }).filter((r) => !area || contains(area, r));
  }, [all, categoryId, assigneeId, onlyMine, municipality, boundaries.municipalities, user]);
  const visible: MapReport[] = status ? base.filter((r) => statusOf(r.status) === status) : base;
  const counts = countByStatus(base);
  const summary = data ? summarize(visible) : undefined;
  const selected = visible.find((r) => r.id === selectedId);

  const chooseMunicipality = (name: string) => {
    setMunicipality(name);
    setSelectedId('');
    const area = boundaries.municipalities?.features.find((f) => f.properties.name === name);
    map.current?.animateToRegion(area ? regionOf(area) : DEFAULT_REGION, 400);
    if (area && !boundaries.show) boundaries.toggle();
  };

  return (
    <View style={s.screen}>
      <View style={s.filters}>
        {staff ? (
          <View style={s.kpis}>
            <Kpi label="En mapa" value={summary?.total} />
            <Kpi label="Sin resolver" value={summary?.open} />
            <Kpi label="Sin asignar" value={summary?.unassigned} />
            <Kpi label="+7 días" value={summary?.stale} />
          </View>
        ) : null}
        <ChipRow>
          <Select
            compact
            label="Municipio"
            value={municipality}
            options={[{ value: '', label: 'Todos los municipios' }, ...(boundaries.municipalities?.features ?? []).map((f) => ({ value: f.properties.name, label: f.properties.name }))]}
            onChange={chooseMunicipality}
          />
          <Select
            compact
            label="Categoría"
            value={categoryId}
            options={[{ value: '', label: 'Todas las categorías' }, ...categories.map((c) => ({ value: c.id, label: c.name }))]}
            onChange={setCategoryId}
          />
          {staff ? (
            <Select
              compact
              label="Responsable"
              value={assigneeId}
              options={[
                { value: '', label: 'Cualquier responsable' },
                { value: 'none', label: 'Sin asignar' },
                { value: user!.id, label: 'Asignados a mí' },
                ...assignees.map((a) => ({ value: a.id, label: a.name })),
              ]}
              onChange={setAssigneeId}
            />
          ) : (
            <Chip label="Solo los míos" selected={onlyMine} onPress={() => setOnlyMine(!onlyMine)} icon="person" />
          )}
          <Chip label="Actualizar" onPress={() => void reload()} icon="refresh" />
        </ChipRow>
        <ChipRow>
          {STATUSES.map((k) => (
            <Chip key={k} label={`${STATUS[k].label} ${counts[k]}`} color={STATUS[k].color} selected={status === k} onPress={() => setStatus(status === k ? '' : k)} />
          ))}
        </ChipRow>
        <Notice text={stale ? STALE_TEXT : loading ? 'Cargando reportes...' : ''} tone="info" />
        <Notice text={error || boundaries.error} />
      </View>

      <AppMap
        ref={map}
        style={s.map}
        legend={!selected}
        showsUserLocation
        municipalities={boundaries.municipalities}
        showBoundaries={boundaries.show}
        onToggleBoundaries={boundaries.toggle}
        highlight={municipality}
        onPress={(e) => { if (e.nativeEvent.action !== 'marker-press') setSelectedId(''); }}
      >
        {visible.map((r) => (
          <Marker
            key={`${r.id}-${r.status}`}
            coordinate={{ latitude: r.latitude, longitude: r.longitude }}
            pinColor={STATUS[statusOf(r.status)].color}
            onPress={() => setSelectedId(r.id)}
          />
        ))}
      </AppMap>

      {selected ? (
        <View style={s.panel}>
          <View style={s.panelHead}>
            <Text style={s.panelTitle} numberOfLines={2}>{selected.title}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Cerrar" hitSlop={12} onPress={() => setSelectedId('')}>
              <Ionicons name="close" size={24} color={t.muted} />
            </Pressable>
          </View>
          <Badge status={selected.status} />
          <Text style={s.meta}>
            {selected.category.name} · {ageLabel(selected.createdAt)}
            {municipalityOf(boundaries.municipalities, selected) ? ` · ${municipalityOf(boundaries.municipalities, selected)}` : ''}
          </Text>
          {staff ? (
            <>
              <Text style={s.meta}>Reportó: {selected.author.name}</Text>
              <View style={{ marginTop: 8 }}>
                <StaffActions report={selected} onChanged={(r) => setUpdated((u) => ({ ...u, [r.id]: r }))} />
              </View>
            </>
          ) : null}
          <Button title="Ver detalle" onPress={() => navigation.navigate('Detail', { id: selected.id })} />
        </View>
      ) : null}
    </View>
  );
}

function unique<T extends { id: string; name: string }>(items: T[]): T[] {
  return [...new Map(items.map((i) => [i.id, i])).values()].sort((a, b) => a.name.localeCompare(b.name));
}

function Kpi({ label, value }: { label: string; value?: number }) {
  const s = useStyles(styles);
  return (
    <View style={s.kpi} accessible accessibilityLabel={`${label}: ${value ?? 'sin datos'}`}>
      <Text style={s.kpiValue}>{value ?? '–'}</Text>
      <Text style={s.kpiLabel}>{label}</Text>
    </View>
  );
}

const styles = (t: Theme) => ({
  screen: { flex: 1, backgroundColor: t.bg },
  filters: { paddingHorizontal: 10, paddingVertical: 4, backgroundColor: t.bg },
  kpis: { flexDirection: 'row', gap: 8, marginVertical: 4 },
  kpi: { flex: 1, backgroundColor: t.surface, borderRadius: 10, paddingVertical: 4, alignItems: 'center' },
  kpiValue: { color: t.text, fontSize: 18, fontWeight: '800' },
  kpiLabel: { color: t.muted, fontSize: 11 },
  map: { flex: 1 },
  panel: { backgroundColor: t.surface, borderTopLeftRadius: 18, borderTopRightRadius: 18, padding: 14, borderTopWidth: 1, borderColor: t.border },
  panelHead: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, marginBottom: 6 },
  panelTitle: { color: t.text, fontSize: 16, fontWeight: '700', flex: 1 },
  meta: { color: t.muted, marginTop: 4, fontSize: 13 },
}) as const;
