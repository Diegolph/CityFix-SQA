import React, { useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import MapView, { Marker } from 'react-native-maps';
import { Button, colors, Field, Notice } from '../components/ui';
import { DEFAULT_REGION } from '../config';
import { useAuth } from '../context/AuthContext';
import type { ScreenProps } from '../navigation/types';
import { newId, persistPhoto, queue } from '../offline';
import { reportsService } from '../services/reports.service';
import type { Category } from '../types';

type Coords = { latitude: number; longitude: number };

export default function NewReportScreen({ navigation }: ScreenProps<'NewReport'>) {
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [coords, setCoords] = useState<Coords | null>(null);
  const [error, setError] = useState('');
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    reportsService.categories()
      .then(({ data }) => setCategories(data))
      .catch(() => setError('Conéctate una vez para descargar las categorías.'));
  }, []);

  const pick = async (fromCamera: boolean) => {
    setError('');
    const permission = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return setError('Sin permiso para acceder a las fotos o la cámara.');
    const options: ImagePicker.ImagePickerOptions = {
      mediaTypes: ['images'],
      quality: 0.6,
      // sin esto el iPhone entrega HEIC, que la API rechaza
      preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
    };
    const result = fromCamera
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
    if (result.canceled) return;
    const asset = result.assets[0];
    if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) return setError('La foto no puede pesar más de 5 MB.');
    setPhoto(asset);
  };

  const locate = async () => {
    setError('');
    setLocating(true);
    try {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (!granted) return setError('Sin permiso de ubicación. Puedes tocar el mapa para marcar el lugar.');
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      setCoords({ latitude: position.coords.latitude, longitude: position.coords.longitude });
    } catch {
      setError('No se pudo obtener la ubicación. Toca el mapa para marcar el lugar.');
    } finally {
      setLocating(false);
    }
  };

  const submit = async () => {
    if (title.trim().length < 3) return setError('El título necesita al menos 3 caracteres.');
    if (description.trim().length < 10) return setError('La descripción necesita al menos 10 caracteres.');
    if (!categoryId) return setError('Elige una categoría.');
    setError('');
    setSaving(true);
    try {
      // siempre pasa por la cola: con red se envía al momento, sin red queda guardado
      await queue.add({
        clientId: newId(),
        userId: user!.id,
        title: title.trim(),
        description: description.trim(),
        categoryId,
        ...(coords ?? {}),
        photoUri: photo ? await persistPhoto(photo.uri, photo.mimeType) : undefined,
        createdAt: new Date().toISOString(),
      });
      void queue.flush(user!.id).catch(() => {});
      navigation.goBack();
    } catch {
      setError('No se pudo guardar el reporte en el dispositivo.');
      setSaving(false);
    }
  };

  return (
    <ScrollView style={s.container} contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <Notice text={error} />
      <Field placeholder="Título (p. ej. Bache en la esquina)" value={title} onChangeText={setTitle} maxLength={120} />
      <Field placeholder="Describe el problema" value={description} onChangeText={setDescription} maxLength={2000} multiline />

      <Text style={s.label}>Categoría</Text>
      <View style={s.chips}>
        {categories.map((c) => (
          <TouchableOpacity key={c.id} onPress={() => setCategoryId(c.id)} style={[s.chip, categoryId === c.id && s.chipOn]}>
            <Text style={[s.chipText, categoryId === c.id && { color: '#fff' }]}>{c.name}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={s.label}>Foto</Text>
      {photo ? <Image source={{ uri: photo.uri }} style={s.photo} /> : null}
      <Button title="Tomar foto" variant="secondary" onPress={() => void pick(true)} />
      <Button title="Elegir de la galería" variant="secondary" onPress={() => void pick(false)} />

      <Text style={s.label}>Ubicación</Text>
      <Button title="Usar mi ubicación (GPS)" variant="secondary" loading={locating} onPress={() => void locate()} />
      <MapView
        style={s.map}
        initialRegion={DEFAULT_REGION}
        region={coords ? { ...coords, latitudeDelta: 0.005, longitudeDelta: 0.005 } : undefined}
        onPress={(e) => setCoords(e.nativeEvent.coordinate)}
      >
        {coords ? <Marker coordinate={coords} draggable onDragEnd={(e) => setCoords(e.nativeEvent.coordinate)} /> : null}
      </MapView>
      <Text style={s.hint}>
        {coords ? `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}` : 'Toca el mapa para marcar el lugar exacto.'}
      </Text>

      <Button title="Enviar reporte" onPress={submit} loading={saving} />
      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  label: { fontWeight: '700', color: colors.text, marginTop: 14, marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderColor: colors.border, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: '#fff' },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.text },
  photo: { width: '100%', height: 200, borderRadius: 12 },
  map: { height: 240, borderRadius: 12, marginTop: 10 },
  hint: { color: colors.muted, marginTop: 6 },
});
