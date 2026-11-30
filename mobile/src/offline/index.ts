import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { api, ApiError } from '../services/api';
import { SESSION_USER_KEY } from '../services/session';
import { createQueue, type PendingReport } from './queue';

export type { PendingReport } from './queue';

export const newId = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 3) | 8).toString(16);
  });

const pendingDir = () => new Directory(Paths.document, 'pending');

// se reconstruye por nombre: en iOS la ruta absoluta cambia al actualizar la app
const storedFile = (uri: string) => new File(pendingDir(), uri.slice(uri.lastIndexOf('/') + 1));

/** Copia la foto a almacenamiento permanente: la caché de la cámara puede borrarse antes de enviar. */
export async function persistPhoto(uri: string, mimeType: string | undefined): Promise<string> {
  // en Android el selector recomprime a JPEG aunque siga reportando image/webp
  const ext = mimeType === 'image/png' ? '.png' : mimeType === 'image/webp' && Platform.OS === 'ios' ? '.webp' : '.jpg';
  const dir = pendingDir();
  dir.create({ intermediates: true, idempotent: true });
  const target = new File(dir, `${newId()}${ext}`);
  await new File(uri).copy(target);
  return target.uri;
}

export async function disposePhoto(uri: string) {
  const file = storedFile(uri);
  if (file.exists) file.delete();
}

function send(item: PendingReport) {
  const form = new FormData();
  form.append('title', item.title);
  form.append('description', item.description);
  form.append('categoryId', item.categoryId);
  form.append('clientId', item.clientId);
  if (item.latitude !== undefined && item.longitude !== undefined) {
    form.append('latitude', String(item.latitude));
    form.append('longitude', String(item.longitude));
  }
  // el fetch de Expo no acepta { uri }; File implementa Blob con nombre y tipo
  if (item.photoUri) {
    const photo = storedFile(item.photoUri);
    // sin esto el fallo parecería falta de red y bloquearía toda la cola
    if (!photo.exists) return Promise.reject(new ApiError(400, 'MISSING_PHOTO', 'La foto ya no está en el dispositivo'));
    form.append('image', photo as unknown as Blob);
  }
  return api.request('/reports', { method: 'POST', body: form });
}

export const queue = createQueue({
  storage: AsyncStorage,
  send,
  disposePhoto,
  isActive: async (userId) => {
    const saved = await AsyncStorage.getItem(SESSION_USER_KEY);
    return saved !== null && (JSON.parse(saved) as { id: string }).id === userId;
  },
});
