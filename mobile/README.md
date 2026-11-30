# CityFix móvil

App Expo (React Native) con la misma sesión y reglas que la web. Sigue el tema claro u oscuro del teléfono.

| Rol | Pestañas | Qué puede hacer |
|---|---|---|
| Ciudadanía | Mis reportes, Mapa, Cuenta | Reportar con foto y GPS, seguir sus reportes, comentar |
| Operador | Panel, Mapa operativo, Reportes, Más | Indicadores, filtros, cambiar el estado de lo que tiene asignado |
| Administrador | Las mismas | Además asignar responsables, categorías y roles de usuarios |

Los mapas tienen una leyenda de colores por estado (Abierto, Asignado, En proceso, Resuelto, Rechazado) y un botón
"Municipios" que dibuja los límites y nombres (datos de OpenStreetMap, ODbL). El mapa se puede filtrar por municipio.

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
npm run lint              # cero advertencias, sin `any`
npm test
npm run test:coverage     # umbral 80 % en líneas, ramas, funciones y sentencias
```

Los tests (Jest + Testing Library) montan la app completa contra una API simulada. Los módulos nativos (mapas,
cámara, GPS, llavero, archivos) se sustituyen en `tests/setup.ts`, así que su comportamiento real solo se comprueba
en un dispositivo.
