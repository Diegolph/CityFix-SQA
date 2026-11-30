import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { errorMessage, selectableStatuses, STATUS, statusOf } from '../lib/format';
import { can, isStaff } from '../lib/permissions';
import { staffService } from '../services/reports.service';
import { type Theme, useStyles } from '../theme';
import type { Report, ReportStatus, User } from '../types';
import { Notice, Select } from './ui';

/** Cambiar estado y asignar responsable, según los permisos de quien está en sesión. */
export function StaffActions({ report, onChanged }: { report: Report; onChanged: (r: Report) => void }) {
  const s = useStyles(styles);
  const { user } = useAuth();
  const admin = can.manageCatalog(user);
  const [people, setPeople] = useState<User[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (admin) staffService.assignable().then(setPeople).catch(() => {});
  }, [admin]);

  useEffect(() => setError(''), [report.id]);

  if (!isStaff(user)) return null;

  const run = async (action: () => Promise<Report>) => {
    setBusy(true);
    setError('');
    try {
      onChanged(await action());
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const assigneeOptions = [{ value: '', label: 'Sin asignar' }, ...people.map((p) => ({ value: p.id, label: p.name }))];
  if (report.assignee && !people.some((p) => p.id === report.assignee!.id)) {
    assigneeOptions.push({ value: report.assignee.id, label: report.assignee.name });
  }

  return (
    <View>
      <Notice text={error} />
      <Text style={s.label}>Estado</Text>
      <Select
        label="Cambiar estado"
        value={statusOf(report.status)}
        disabled={busy || !can.changeStatus(user, report)}
        options={selectableStatuses(statusOf(report.status), Boolean(report.assignee)).map((k) => ({ value: k, label: STATUS[k].label }))}
        onChange={(v) => void run(() => staffService.changeStatus(report.id, v as ReportStatus))}
      />
      {!can.changeStatus(user, report) ? <Text style={s.hint}>Solo puedes cambiar el estado de reportes asignados a ti.</Text> : null}
      <Text style={s.label}>Responsable</Text>
      {admin ? (
        <Select
          label="Asignar a"
          value={report.assignee?.id ?? ''}
          disabled={busy}
          options={assigneeOptions}
          onChange={(v) => void run(() => staffService.assign(report.id, v || null))}
        />
      ) : (
        <Text style={s.value}>{report.assignee?.name ?? 'Sin asignar'}</Text>
      )}
    </View>
  );
}

const styles = (t: Theme) => ({
  label: { color: t.muted, fontSize: 12, fontWeight: '700', marginBottom: 4 },
  value: { color: t.text, fontSize: 16, marginBottom: 8 },
  hint: { color: t.muted, fontSize: 12, marginBottom: 8, marginTop: -4 },
}) as const;
