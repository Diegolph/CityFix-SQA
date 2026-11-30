import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import MapView, { Callout, Marker } from 'react-native-maps';
import { colors, Notice, STATUS } from '../components/ui';
import { DEFAULT_REGION } from '../config';
import { useAuth } from '../context/AuthContext';
import type { ScreenProps } from '../navigation/types';
import { reportsService } from '../services/reports.service';
import type { MapReport, ReportStatus } from '../types';

export default function MapScreen({ navigation }: ScreenProps<'Map'>) {
  const { user } = useAuth();
  const [reports, setReports] = useState<MapReport[]>([]);
  const [onlyMine, setOnlyMine] = useState(false);
  const [status, setStatus] = useState<ReportStatus | null>(null);
  const [notice, setNotice] = useState('');

  useFocusEffect(useCallback(() => {
    reportsService.map()
      .then(({ data, stale }) => { setReports(data); setNotice(stale ? 'Sin conexión: datos guardados.' : ''); })
      .catch(() => setNotice('No se pudo cargar el mapa.'));
  }, []));

  const visible = reports.filter((r) => (!onlyMine || r.author.id === user!.id) && (!status || r.status === status));

  const chip = (label: string, on: boolean, onPress: () => void, color = colors.primary) => (
    <TouchableOpacity key={label} onPress={onPress} style={[s.chip, on && { backgroundColor: color, borderColor: color }]}>
      <Text style={[s.chipText, on && { color: '#fff' }]}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={{ flex: 1 }}>
      <MapView style={{ flex: 1 }} initialRegion={DEFAULT_REGION} showsUserLocation>
        {visible.map((r) => (
          <Marker key={`${r.id}-${r.status}`} coordinate={r} pinColor={STATUS[r.status].color}>
            <Callout onPress={() => navigation.navigate('Detail', { id: r.id })}>
              <View style={s.callout}>
                <Text style={s.calloutTitle}>{r.title}</Text>
                <Text>{r.category.name} · {STATUS[r.status].label}</Text>
                <Text style={{ color: colors.primary }}>Ver detalle</Text>
              </View>
            </Callout>
          </Marker>
        ))}
      </MapView>
      <View style={s.filters}>
        <Notice text={notice} tone="info" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {chip(onlyMine ? 'Solo los míos' : 'Todos', onlyMine, () => setOnlyMine(!onlyMine))}
          {(Object.keys(STATUS) as ReportStatus[]).map((k) =>
            chip(STATUS[k].label, status === k, () => setStatus(status === k ? null : k), STATUS[k].color))}
        </ScrollView>
        <Text style={s.count}>{visible.length} reportes</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  filters: { position: 'absolute', top: 10, left: 10, right: 10 },
  chip: { backgroundColor: '#fff', borderRadius: 20, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, paddingVertical: 8, marginRight: 8 },
  chipText: { color: colors.text, fontWeight: '600' },
  count: { alignSelf: 'flex-start', marginTop: 8, backgroundColor: '#fff', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  callout: { width: 200 },
  calloutTitle: { fontWeight: '700' },
});
