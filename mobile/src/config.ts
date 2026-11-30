// En el emulador de Android, 10.0.2.2 es la computadora anfitriona. En un celular físico usa la IP de tu PC.
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:3000/api').replace(/\/$/, '');

/** `imageUrl` llega relativa (/uploads/...) y se sirve desde el mismo host de la API. */
export const assetUrl = (path: string) => `${API_URL.replace(/\/api$/, '')}${path}`;

// Oaxaca de Juárez
export const DEFAULT_REGION = { latitude: 17.0654, longitude: -96.7236, latitudeDelta: 0.07, longitudeDelta: 0.07 };
