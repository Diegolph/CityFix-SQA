# CityFix móvil

App Expo (React Native) para ciudadanos: registro e inicio de sesión, reportes con foto y ubicación, mapa de la ciudad,
seguimiento con historial y comentarios, y modo sin conexión.

## Arranque

```bash
cp .env.example .env      # EXPO_PUBLIC_API_URL con la IP de tu computadora
npm install
npx expo start
```

En el emulador de Android se puede usar `http://10.0.2.2:3000/api` (valor por defecto).

## Modo sin conexión

- Todo reporte nuevo entra primero a una cola local (con una copia de la foto). Con red se envía al momento.
- La cola se reintenta al recuperar la conexión, al volver a la app y al deslizar la lista hacia abajo.
- Cada reporte lleva un `clientId`: si la respuesta se pierde y se reintenta, el servidor no lo duplica.
- Si el servidor lo rechaza (datos inválidos), queda marcado para reintentar o descartar.
- Reportes, categorías, mapa y detalles ya vistos se pueden consultar sin red. Comentar requiere conexión.

## Mapas

`react-native-maps` funciona en Expo Go sin configuración. Para un APK propio en Android se necesita una API key de
Google Maps (`android.config.googleMaps.apiKey` en `app.json`). Un build de producción además requiere que la API use HTTPS.

## Verificación

```bash
npm run typecheck
npm test                  # cliente HTTP (refresh) y cola sin conexión
```
