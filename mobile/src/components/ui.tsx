import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TextInputProps, TouchableOpacity, View } from 'react-native';
import type { ReportStatus } from '../types';

export const colors = { primary: '#0b6bcb', danger: '#c62828', text: '#1f2933', muted: '#6b7280', bg: '#f4f6f8', border: '#d9dee5' };

export const STATUS: Record<ReportStatus, { label: string; color: string }> = {
  PENDING: { label: 'Pendiente', color: '#d97706' },
  IN_PROGRESS: { label: 'En proceso', color: '#2563eb' },
  RESOLVED: { label: 'Resuelto', color: '#15803d' },
  REJECTED: { label: 'Rechazado', color: '#b91c1c' },
};

export const formatDate = (iso: string) => new Date(iso).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });

export const Badge = ({ status }: { status: ReportStatus }) => (
  <View style={[styles.badge, { backgroundColor: STATUS[status].color }]}>
    <Text style={styles.badgeText}>{STATUS[status].label}</Text>
  </View>
);

export function Button({ title, onPress, loading, variant = 'primary' }: {
  title: string; onPress: () => void; loading?: boolean; variant?: 'primary' | 'secondary' | 'danger';
}) {
  const secondary = variant === 'secondary';
  return (
    <TouchableOpacity
      accessibilityRole="button"
      disabled={loading}
      onPress={onPress}
      style={[styles.button, variant === 'danger' && styles.danger, secondary && styles.secondary]}
    >
      {loading ? <ActivityIndicator color={secondary ? colors.primary : '#fff'} /> : (
        <Text style={[styles.buttonText, secondary && { color: colors.primary }]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

export const Field = (props: TextInputProps) => (
  <TextInput placeholderTextColor="#8a94a3" {...props} style={[styles.input, props.multiline && styles.multiline]} />
);

export const Notice = ({ text, tone = 'error' }: { text: string; tone?: 'error' | 'info' }) =>
  text ? <Text style={[styles.notice, tone === 'info' && styles.info]}>{text}</Text> : null;

const styles = StyleSheet.create({
  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12 },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  button: { backgroundColor: colors.primary, minHeight: 48, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginTop: 10, paddingHorizontal: 16 },
  secondary: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.primary },
  danger: { backgroundColor: colors.danger },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 14, minHeight: 48, marginBottom: 12, fontSize: 16, color: colors.text },
  multiline: { minHeight: 110, paddingTop: 12, textAlignVertical: 'top' },
  notice: { backgroundColor: '#fdecea', color: colors.danger, padding: 10, borderRadius: 8, marginBottom: 12 },
  info: { backgroundColor: '#e8f1fb', color: '#0b4f8a' },
});
