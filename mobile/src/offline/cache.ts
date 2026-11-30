import AsyncStorage from '@react-native-async-storage/async-storage';
import { NetworkError } from '../services/api';

const PREFIX = 'cache:';

/** Red primero; sin conexión devuelve la última copia guardada. */
export async function cached<T>(key: string, load: () => Promise<T>): Promise<{ data: T; stale: boolean }> {
  try {
    const data = await load();
    await AsyncStorage.setItem(PREFIX + key, JSON.stringify(data));
    return { data, stale: false };
  } catch (e) {
    if (!(e instanceof NetworkError)) throw e;
    const saved = await AsyncStorage.getItem(PREFIX + key);
    if (!saved) throw e;
    return { data: JSON.parse(saved) as T, stale: true };
  }
}

export async function clearCache() {
  const keys = await AsyncStorage.getAllKeys();
  for (const k of keys.filter((k) => k.startsWith(PREFIX))) await AsyncStorage.removeItem(k);
}
