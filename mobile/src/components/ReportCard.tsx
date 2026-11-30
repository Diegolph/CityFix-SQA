import React from 'react';
import { Text, View } from 'react-native';
import { formatDate } from '../lib/format';
import { ageLabel } from '../lib/mapData';
import { type Theme, useStyles } from '../theme';
import type { Report } from '../types';
import { Badge, Card } from './ui';

export function ReportCard({ report, onPress, staff }: { report: Report; onPress: () => void; staff?: boolean }) {
  const s = useStyles(styles);
  return (
    <Card onPress={onPress} label={report.title}>
      <Text style={s.title}>{report.title}</Text>
      <Text style={s.meta}>{report.category.name} · {formatDate(report.createdAt)} · {report.commentsCount} comentarios</Text>
      {staff ? <Text style={s.meta}>{report.assignee?.name ?? 'Sin asignar'} · {ageLabel(report.createdAt)}</Text> : null}
      <View style={{ marginTop: 6 }}>
        <Badge status={report.status} />
      </View>
    </Card>
  );
}

const styles = (t: Theme) => ({
  title: { fontSize: 16, fontWeight: '700', color: t.text },
  meta: { color: t.muted, marginTop: 4, fontSize: 13 },
}) as const;
