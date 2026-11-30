import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import { api } from '../services/api';
import { createQueue, type PendingReport } from './queue';

export type { PendingReport } from './queue';

export const newId = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 3) | 8).toString(16);
  });

/** Copia la foto a almacenamiento permanente: la caché de la cámara puede borrarse antes de enviar. */
export async function persistPhoto(uri: string, mimeType: string | undefined): Promise<string> {
  const ext = mimeType === 'image/png' ? '.png' : mimeType === 'image/webp' ? '.webp' : '.jpg';
  const dir = new Directory(Paths.document, 'pending');
  dir.create({ intermediates: true, idempotent: true });
  const target = new File(dir, `${newId()}${ext}`);
  await new File(uri).copy(target);
  return target.uri;
}

export async function disposePhoto(uri: string) {
  const file = new File(uri);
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
  if (item.photoUri) form.append('image', new File(item.photoUri) as unknown as Blob);
  return api.request('/reports', { method: 'POST', body: form });
}

export const queue = createQueue({ storage: AsyncStorage, send, disposePhoto });
