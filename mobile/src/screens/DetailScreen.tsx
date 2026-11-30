import React, { useCallback, useState } from 'react';
import { Image, RefreshControl, ScrollView, Text, View } from 'react-native';
import { Marker } from 'react-native-maps';
import { AppMap } from '../components/AppMap';
import { StaffActions } from '../components/StaffActions';
import { Badge, Button, Card, Field, Loading, Notice, SectionTitle } from '../components/ui';
import { assetUrl } from '../config';
import { useAuth } from '../context/AuthContext';
import { useBoundaries } from '../hooks/useBoundaries';
import { STALE_TEXT, useLoad } from '../hooks/useLoad';
import { errorMessage, formatDate, STATUS, statusOf } from '../lib/format';
import { municipalityOf } from '../lib/geo';
import { isStaff } from '../lib/permissions';
import type { ScreenProps } from '../navigation/types';
import { reportsService } from '../services/reports.service';
import { type Theme, useStyles } from '../theme';

export default function DetailScreen({ route }: Pick<ScreenProps<'Detail'>, 'route'>) {
  const { id } = route.params;
  const { user } = useAuth();
  const s = useStyles(styles);
  const boundaries = useBoundaries();
  const load = useCallback(() => reportsService.detail(id), [id]);
  const { data, stale, error, reload, refresh, refreshing } = useLoad(load);
  const [text, setText] = useState('');
  const [failure, setFailure] = useState('');
  const [sending, setSending] = useState(false);

  const comment = async () => {
    if (!text.trim()) return;
    setSending(true);
    setFailure('');
    try {
      await reportsService.comment(id, text.trim());
      setText('');
      await reload();
    } catch (e) {
      setFailure(errorMessage(e));
    } finally {
      setSending(false);
    }
  };

  if (!data) {
    return <View style={[s.screen, { padding: 20 }]}>{error ? <Notice text={error} /> : <Loading />}</View>;
  }
  const { report, history, comments } = data;
  const point = report.latitude !== null && report.longitude !== null
    ? { latitude: report.latitude, longitude: report.longitude }
    : null;
  const municipality = point ? municipalityOf(boundaries.municipalities, point) : null;
  const status = statusOf(report.status);

  return (
    <ScrollView
      style={s.screen}
      contentContainerStyle={{ padding: 14 }}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
    >
      <Notice text={stale ? STALE_TEXT : ''} tone="info" />
      <Text style={s.title}>{report.title}</Text>
      <Badge status={report.status} />
      <Text style={s.hint}>{STATUS[status].meaning}</Text>
      <Text style={s.meta}>{report.category.name} · {formatDate(report.createdAt)} · {report.author.name}</Text>
      {report.imageUrl ? <Image accessibilityLabel="Foto del reporte" source={{ uri: assetUrl(report.imageUrl) }} style={s.photo} /> : null}
      <Text style={s.body}>{report.description}</Text>

      {point ? (
        <>
          <SectionTitle>Ubicación</SectionTitle>
          {municipality ? <Text style={s.meta}>Municipio: {municipality}</Text> : null}
          <AppMap
            style={s.map}
            initialRegion={{ ...point, latitudeDelta: 0.01, longitudeDelta: 0.01 }}
            municipalities={boundaries.municipalities}
            showBoundaries={boundaries.show}
            onToggleBoundaries={boundaries.toggle}
          >
            <Marker coordinate={point} pinColor={STATUS[status].color} />
          </AppMap>
          <View style={s.legendLine}>
            <View style={[s.dot, { backgroundColor: STATUS[status].color }]} />
            <Text style={s.meta}>Color del pin: {STATUS[status].label}</Text>
          </View>
        </>
      ) : null}

      {isStaff(user) ? (
        <>
          <SectionTitle>Gestión</SectionTitle>
          <Card>
            <StaffActions report={report} onChanged={() => void reload()} />
          </Card>
        </>
      ) : (
        <Text style={s.meta}>{report.assignee ? `Lo atiende: ${report.assignee.name}` : 'Aún no tiene responsable asignado.'}</Text>
      )}

      {history ? (
        <>
          <SectionTitle>Historial</SectionTitle>
          {history.map((h) => (
            <View key={h.id} style={s.legendLine}>
              <View style={[s.dot, { backgroundColor: STATUS[statusOf(h.to)].color }]} />
              <Text style={s.meta}>{formatDate(h.createdAt)}: {STATUS[statusOf(h.to)].label}</Text>
            </View>
          ))}
        </>
      ) : null}

      <SectionTitle>Comentarios ({comments.length})</SectionTitle>
      {comments.map((c) => (
        <Card key={c.id}>
          <Text style={s.author}>{c.author.name} · {formatDate(c.createdAt)}</Text>
          <Text style={s.body}>{c.content}</Text>
        </Card>
      ))}
      <Notice text={failure} />
      <Field placeholder="Escribe un comentario" value={text} onChangeText={setText} maxLength={1000} multiline />
      <Button title="Comentar" onPress={comment} loading={sending} />
      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

const styles = (t: Theme) => ({
  screen: { flex: 1, backgroundColor: t.bg },
  title: { fontSize: 22, fontWeight: '800', color: t.text, marginBottom: 8 },
  hint: { color: t.muted, fontSize: 12, marginTop: 4 },
  meta: { color: t.muted, marginTop: 6 },
  photo: { width: '100%', height: 220, borderRadius: 14, marginTop: 12 },
  body: { color: t.text, fontSize: 15, marginTop: 8, lineHeight: 21 },
  map: { height: 260, borderRadius: 14, marginTop: 8 },
  legendLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5, marginTop: 6 },
  author: { color: t.muted, fontSize: 13 },
}) as const;
