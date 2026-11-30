import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, type IconName } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABEL } from '../lib/format';
import { can, isStaff } from '../lib/permissions';
import type { ScreenProps } from '../navigation/types';
import { type Theme, useStyles, useTheme } from '../theme';

export default function MoreScreen({ navigation }: Pick<ScreenProps<'Tabs'>, 'navigation'>) {
  const { user, logout } = useAuth();
  const s = useStyles(styles);
  const t = useTheme();

  const row = (icon: IconName, label: string, onPress: () => void) => (
    <Pressable key={label} accessibilityRole="button" style={s.row} onPress={onPress}>
      <Ionicons name={icon} size={22} color={t.primary} />
      <Text style={s.rowText}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={t.muted} />
    </Pressable>
  );

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ padding: 14 }}>
      <Card>
        <View style={s.profile}>
          <Ionicons name="person-circle" size={52} color={t.muted} />
          <View style={{ flex: 1 }}>
            <Text style={s.name}>{user?.name}</Text>
            <Text style={s.meta}>{user?.email}</Text>
            <Text style={s.meta}>{user ? ROLE_LABEL[user.role] : ''}</Text>
          </View>
        </View>
      </Card>
      {can.manageCatalog(user) ? (
        <Card>
          {row('pricetags', 'Categorías', () => navigation.navigate('Categories'))}
          {row('people', 'Usuarios y roles', () => navigation.navigate('Users'))}
        </Card>
      ) : null}
      {isStaff(user) ? <Card>{row('list', 'Mis reportes', () => navigation.navigate('MyReports'))}</Card> : null}
      <Text style={s.meta}>La app usa el tema claro u oscuro de tu teléfono.</Text>
      <Button variant="danger" icon="log-out-outline" title="Cerrar sesión" onPress={() => void logout()} />
    </ScrollView>
  );
}

const styles = (t: Theme) => ({
  screen: { flex: 1, backgroundColor: t.bg },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { color: t.text, fontSize: 18, fontWeight: '700' },
  meta: { color: t.muted },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 50 },
  rowText: { color: t.text, fontSize: 16, flex: 1 },
}) as const;
