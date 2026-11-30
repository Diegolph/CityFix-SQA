import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { Badge, Button, colors, Field, formatDate, Notice, STATUS } from '../components/ui';
import { assetUrl } from '../config';
import type { ScreenProps } from '../navigation/types';
import { reportsService } from '../services/reports.service';

type Detail = Awaited<ReturnType<typeof reportsService.detail>>['data'];

export default function DetailScreen({ route }: ScreenProps<'Detail'>) {
  const { id } = route.params;
  const [detail, setDetail] = useState<Detail | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data, stale } = await reportsService.detail(id);
      setDetail(data);
      setNotice(stale ? 'Sin conexión: mostrando la última copia guardada.' : '');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar el reporte');
    }
  }, [id]);

  useEffect(() => { void load(); }, [load]);

  const comment = async () => {
    if (!text.trim()) return;
    setSending(true);
    setError('');
    try {
      await reportsService.comment(id, text.trim());
      setText('');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo comentar');
    } finally {
      setSending(false);
    }
  };

  if (!detail) {
    return <View style={{ padding: 20 }}>{error ? <Notice text={error} /> : <ActivityIndicator />}</View>;
  }
  const { report, history, comments } = detail;
  const point = report.latitude !== null && report.longitude !== null
    ? { latitude: report.latitude, longitude: report.longitude }
    : null;

  return (
    <ScrollView style={s.container} contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <Notice text={notice} tone="info" />
      <Text style={s.title}>{report.title}</Text>
      <Badge status={report.status} />
      <Text style={s.meta}>{report.category.name} · {formatDate(report.createdAt)} · {report.author.name}</Text>
      {report.imageUrl ? <Image source={{ uri: assetUrl(report.imageUrl) }} style={s.photo} /> : null}
      <Text style={s.body}>{report.description}</Text>
      {point ? (
        <MapView style={s.map} initialRegion={{ ...point, latitudeDelta: 0.005, longitudeDelta: 0.005 }}>
          <Marker coordinate={point} pinColor={STATUS[report.status].color} />
        </MapView>
      ) : null}

      <Text style={s.section}>Historial</Text>
      {history.map((h) => (
        <Text key={h.id} style={s.meta}>{formatDate(h.createdAt)}: {STATUS[h.to].label}</Text>
      ))}

      <Text style={s.section}>Comentarios ({comments.length})</Text>
      {comments.map((c) => (
        <View key={c.id} style={s.comment}>
          <Text style={s.author}>{c.author.name} · {formatDate(c.createdAt)}</Text>
          <Text style={s.body}>{c.content}</Text>
        </View>
      ))}
      <Notice text={error} />
      <Field placeholder="Escribe un comentario" value={text} onChangeText={setText} maxLength={1000} multiline />
      <Button title="Comentar" onPress={comment} loading={sending} />
      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  title: { fontSize: 22, fontWeight: '700', color: colors.text, marginBottom: 8 },
  meta: { color: colors.muted, marginTop: 6 },
  photo: { width: '100%', height: 220, borderRadius: 12, marginTop: 12 },
  body: { color: colors.text, fontSize: 15, marginTop: 8, lineHeight: 21 },
  map: { height: 180, borderRadius: 12, marginTop: 12 },
  section: { fontSize: 17, fontWeight: '700', color: colors.text, marginTop: 20, marginBottom: 6 },
  comment: { backgroundColor: '#fff', borderRadius: 10, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: colors.border },
  author: { color: colors.muted, fontSize: 13 },
});
