import React, { useState } from 'react';
import {
  ActivityIndicator, FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, TextInputProps, View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { STATUS, statusOf } from '../lib/format';
import { type Theme, useStyles, useTheme } from '../theme';
import type { ReportStatus } from '../types';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

export const Badge = ({ status }: { status: ReportStatus }) => {
  const s = useStyles(styles);
  const info = STATUS[statusOf(status)];
  return (
    <View style={[s.badge, { borderColor: info.color }]}>
      <View style={[s.dot, { backgroundColor: info.color }]} />
      <Text style={s.badgeText}>{info.label}</Text>
    </View>
  );
};

export function Button({ title, onPress, loading, disabled, variant = 'primary', icon }: {
  title: string; onPress: () => void; loading?: boolean; disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'danger'; icon?: IconName;
}) {
  const s = useStyles(styles);
  const t = useTheme();
  const color = variant === 'primary' ? t.onPrimary : variant === 'danger' ? t.danger : t.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled || loading), busy: Boolean(loading) }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        s.button, variant !== 'primary' && s.outline, variant !== 'primary' && { borderColor: color },
        (pressed || disabled) && { opacity: 0.6 },
      ]}
    >
      {loading ? <ActivityIndicator color={color} /> : (
        <>
          {icon ? <Ionicons name={icon} size={18} color={color} /> : null}
          <Text style={[s.buttonText, { color }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

export function Field(props: TextInputProps) {
  const s = useStyles(styles);
  const t = useTheme();
  return (
    <TextInput
      placeholderTextColor={t.muted}
      keyboardAppearance={t.dark ? 'dark' : 'light'}
      selectionColor={t.primary}
      accessibilityLabel={props.placeholder}
      {...props}
      style={[s.input, props.multiline && s.multiline, props.style]}
    />
  );
}

export function Notice({ text, tone = 'error' }: { text: string; tone?: 'error' | 'info' }) {
  const s = useStyles(styles);
  if (!text) return null;
  return (
    <Text accessibilityRole="alert" style={[s.notice, tone === 'info' && s.info]}>{text}</Text>
  );
}

export function Card({ children, onPress, label }: { children: React.ReactNode; onPress?: () => void; label?: string }) {
  const s = useStyles(styles);
  if (!onPress) return <View style={s.card}>{children}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [s.card, pressed && { opacity: 0.7 }]}>
      {children}
    </Pressable>
  );
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  const s = useStyles(styles);
  return <Text accessibilityRole="header" style={s.section}>{children}</Text>;
}

export function Chip({ label, selected, onPress, color, icon }: {
  label: string; selected?: boolean; onPress: () => void; color?: string; icon?: IconName;
}) {
  const s = useStyles(styles);
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: Boolean(selected) }}
      onPress={onPress}
      style={[s.chip, selected && { borderColor: color ?? t.primary, backgroundColor: t.raised, borderWidth: 2 }]}
    >
      {color ? <View style={[s.dot, { backgroundColor: color }]} /> : null}
      {icon ? <Ionicons name={icon} size={16} color={t.text} /> : null}
      <Text style={s.chipText}>{label}</Text>
    </Pressable>
  );
}

export function ChipRow({ children }: { children: React.ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
      {children}
    </ScrollView>
  );
}

export interface Option { value: string; label: string }

/** Selector con hoja inferior; evita dependencias nativas adicionales. */
export function Select({ label, value, options, onChange, disabled, compact }: {
  label: string; value: string; options: Option[]; onChange: (v: string) => void; disabled?: boolean; compact?: boolean;
}) {
  const s = useStyles(styles);
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value)?.label ?? label;
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${current}`}
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={[compact ? s.chip : s.select, disabled && { opacity: 0.5 }]}
      >
        <Text numberOfLines={1} style={compact ? s.chipText : s.selectText}>{current}</Text>
        <Ionicons name="chevron-down" size={16} color={t.muted} />
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)} statusBarTranslucent>
        <Pressable accessibilityLabel="Cerrar" style={s.backdrop} onPress={() => setOpen(false)} />
        <View style={[s.sheet, { paddingBottom: insets.bottom + 8 }]}>
          <Text style={s.sheetTitle}>{label}</Text>
          <FlatList
            data={options}
            keyExtractor={(o) => o.value || 'all'}
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="menuitem"
                accessibilityState={{ selected: item.value === value }}
                style={s.option}
                onPress={() => { setOpen(false); if (item.value !== value) onChange(item.value); }}
              >
                <Text style={s.selectText}>{item.label}</Text>
                {item.value === value ? <Ionicons name="checkmark" size={20} color={t.primary} /> : null}
              </Pressable>
            )}
          />
        </View>
      </Modal>
    </>
  );
}

export function Stat({ label, value, color, onPress }: { label: string; value?: number; color?: string; onPress?: () => void }) {
  const s = useStyles(styles);
  return (
    <Pressable
      accessibilityLabel={`${label}: ${value ?? 'sin datos'}`}
      disabled={!onPress}
      onPress={onPress}
      style={[s.stat, color ? { borderLeftColor: color, borderLeftWidth: 4 } : null]}
    >
      <Text style={s.statValue}>{value ?? '–'}</Text>
      <Text style={s.statLabel}>{label}</Text>
    </Pressable>
  );
}

export function Loading() {
  const t = useTheme();
  return <ActivityIndicator style={{ padding: 32 }} size="large" color={t.primary} />;
}

export function Empty({ icon = 'file-tray-outline', text }: { icon?: IconName; text: string }) {
  const s = useStyles(styles);
  const t = useTheme();
  return (
    <View style={s.empty}>
      <Ionicons name={icon} size={40} color={t.muted} />
      <Text style={s.emptyText}>{text}</Text>
    </View>
  );
}

const styles = (t: Theme) => ({
  badge: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  badgeText: { color: t.text, fontSize: 12, fontWeight: '700' },
  button: { flexDirection: 'row', gap: 8, backgroundColor: t.primary, minHeight: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 10, paddingHorizontal: 16 },
  outline: { backgroundColor: 'transparent', borderWidth: 1 },
  buttonText: { fontSize: 16, fontWeight: '700' },
  input: { backgroundColor: t.surface, borderWidth: 1, borderColor: t.border, borderRadius: 12, paddingHorizontal: 14, minHeight: 48, marginBottom: 12, fontSize: 16, color: t.text },
  multiline: { minHeight: 110, paddingTop: 12, textAlignVertical: 'top' },
  notice: { backgroundColor: t.dangerBg, color: t.danger, padding: 10, borderRadius: 10, marginBottom: 12 },
  info: { backgroundColor: t.infoBg, color: t.infoText },
  card: { backgroundColor: t.surface, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: StyleSheet.hairlineWidth, borderColor: t.border },
  section: { fontSize: 17, fontWeight: '700', color: t.text, marginTop: 14, marginBottom: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 38, backgroundColor: t.surface, borderRadius: 20, borderWidth: 1, borderColor: t.border, paddingHorizontal: 14, maxWidth: 240 },
  chipText: { color: t.text, fontWeight: '600', flexShrink: 1 },
  select: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, backgroundColor: t.surface, borderWidth: 1, borderColor: t.border, borderRadius: 12, paddingHorizontal: 14, minHeight: 48, marginBottom: 10 },
  selectText: { color: t.text, fontSize: 16, flexShrink: 1 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { maxHeight: '60%', backgroundColor: t.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingTop: 14 },
  sheetTitle: { color: t.muted, fontWeight: '700', paddingHorizontal: 20, paddingBottom: 8 },
  option: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, minHeight: 52 },
  stat: { flexGrow: 1, flexBasis: '30%', backgroundColor: t.surface, borderRadius: 14, padding: 12, borderWidth: StyleSheet.hairlineWidth, borderColor: t.border },
  statValue: { fontSize: 24, fontWeight: '800', color: t.text },
  statLabel: { fontSize: 12, color: t.muted, marginTop: 2 },
  empty: { alignItems: 'center', padding: 28, gap: 8 },
  emptyText: { color: t.muted, textAlign: 'center' },
}) as const;
