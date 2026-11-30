import React, { useState } from 'react';
import { Alert, FlatList, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, Empty, Field, Loading, Notice } from '../components/ui';
import { useLoad } from '../hooks/useLoad';
import { errorMessage } from '../lib/format';
import { reportsService, staffService } from '../services/reports.service';
import { type Theme, useStyles, useTheme } from '../theme';
import type { Category } from '../types';

export default function CategoriesScreen() {
  const s = useStyles(styles);
  const t = useTheme();
  const { data, error, loading, reload } = useLoad(reportsService.categories);
  const [name, setName] = useState('');
  const [editing, setEditing] = useState<Category | null>(null);
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setFailure('');
    try {
      await action();
      setName('');
      setEditing(null);
      await reload();
    } catch (e) {
      setFailure(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    if (name.trim().length < 2) return setFailure('El nombre necesita al menos 2 caracteres.');
    void run(() => (editing ? staffService.renameCategory(editing.id, name.trim()) : staffService.createCategory(name.trim())));
  };

  const remove = (c: Category) =>
    Alert.alert('Eliminar categoría', `¿Eliminar "${c.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => void run(() => staffService.removeCategory(c.id)) },
    ]);

  return (
    <FlatList
      style={s.screen}
      contentContainerStyle={{ padding: 14 }}
      keyboardShouldPersistTaps="handled"
      data={data ?? []}
      keyExtractor={(c) => c.id}
      ListHeaderComponent={
        <View style={{ marginBottom: 12 }}>
          <Notice text={failure || error} />
          <Field placeholder={editing ? 'Nuevo nombre' : 'Nueva categoría'} value={name} onChangeText={setName} maxLength={60} />
          <Button title={editing ? 'Guardar nombre' : 'Agregar categoría'} onPress={save} loading={busy} />
          {editing ? <Button variant="secondary" title="Cancelar" onPress={() => { setEditing(null); setName(''); }} /> : null}
        </View>
      }
      ListEmptyComponent={loading ? <Loading /> : <Empty text="No hay categorías." />}
      renderItem={({ item }) => (
        <Card>
          <View style={s.row}>
            <Text style={s.name}>{item.name}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={`Renombrar ${item.name}`} hitSlop={10} onPress={() => { setEditing(item); setName(item.name); }}>
              <Ionicons name="create-outline" size={22} color={t.primary} />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={`Eliminar ${item.name}`} hitSlop={10} onPress={() => remove(item)}>
              <Ionicons name="trash-outline" size={22} color={t.danger} />
            </Pressable>
          </View>
        </Card>
      )}
    />
  );
}

const styles = (t: Theme) => ({
  screen: { flex: 1, backgroundColor: t.bg },
  row: { flexDirection: 'row', alignItems: 'center', gap: 22 },
  name: { color: t.text, fontSize: 16, flex: 1 },
}) as const;
