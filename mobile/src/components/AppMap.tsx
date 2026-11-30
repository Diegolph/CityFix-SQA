import React, { forwardRef, useEffect, useState } from 'react';
import { Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import MapView, { Marker, Polygon, type MapViewProps } from 'react-native-maps';
import { DEFAULT_REGION } from '../config';
import { STATUS, STATUSES } from '../lib/format';
import { areas } from '../lib/geo';
import { DARK_MAP_STYLE, type Theme, useStyles, useTheme } from '../theme';
import type { MunicipalitiesDto } from '../types';

interface Props extends Omit<MapViewProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  municipalities?: MunicipalitiesDto | null;
  showBoundaries?: boolean;
  onToggleBoundaries?: () => void;
  highlight?: string;
  /** Muestra la leyenda de colores. */
  legend?: boolean;
  /** Distancia inferior de la leyenda y el botón, para no quedar bajo otros paneles. */
  controlsBottom?: number;
}

/** Nombre del municipio sobre el mapa. */
function NameLabel({ name, latitude, longitude }: { name: string; latitude: number; longitude: number }) {
  const s = useStyles(styles);
  // en Android el marcador debe dibujarse al menos una vez antes de congelarlo
  const [tracks, setTracks] = useState(true);
  useEffect(() => {
    setTracks(true);
    const timer = setTimeout(() => setTracks(false), 800);
    return () => clearTimeout(timer);
  }, [s]);
  return (
    <Marker coordinate={{ latitude, longitude }} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={tracks} tappable={false}>
      <View style={s.nameWrap}>
        <Text style={s.name}>{name}</Text>
      </View>
    </Marker>
  );
}

function Legend() {
  const s = useStyles(styles);
  const t = useTheme();
  const [open, setOpen] = useState(true);
  return (
    <View style={s.legend}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Leyenda de colores"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={s.legendHead}
      >
        <Text style={s.legendTitle}>Colores del mapa</Text>
        <Ionicons name={open ? 'chevron-down' : 'chevron-up'} size={16} color={t.muted} />
      </Pressable>
      {open ? STATUSES.map((k) => (
        <View key={k} style={s.legendRow} accessible accessibilityLabel={`${STATUS[k].label}: ${STATUS[k].meaning}`}>
          <Ionicons name="location" size={18} color={STATUS[k].color} />
          <View style={{ flexShrink: 1 }}>
            <Text style={s.legendLabel}>{STATUS[k].label}</Text>
            <Text style={s.legendMeaning}>{STATUS[k].meaning}</Text>
          </View>
        </View>
      )) : null}
    </View>
  );
}

export const AppMap = forwardRef<MapView, Props>(function AppMap(
  { style, municipalities, showBoundaries, onToggleBoundaries, highlight, legend, controlsBottom = 12, children, ...props },
  ref,
) {
  const s = useStyles(styles);
  const t = useTheme();
  return (
    <View style={[s.wrap, style]}>
      <MapView
        ref={ref}
        style={s.map}
        initialRegion={DEFAULT_REGION}
        userInterfaceStyle={t.dark ? 'dark' : 'light'}
        customMapStyle={t.dark ? DARK_MAP_STYLE : []}
        toolbarEnabled={false}
        {...props}
      >
        {showBoundaries && municipalities?.features.map((f) => {
          const active = f.properties.name === highlight;
          return areas(f).map((a, i) => (
            <Polygon
              key={`${f.properties.osmId}-${i}-${active}-${t.dark}`}
              coordinates={a.outer}
              holes={a.holes}
              strokeColor={t.boundary}
              strokeWidth={active ? 5 : 2}
              fillColor={active ? t.boundaryActive : t.boundaryFill}
            />
          ));
        })}
        {showBoundaries && municipalities?.features.map((f) => (
          <NameLabel key={`n-${f.properties.osmId}`} name={f.properties.name} latitude={f.properties.center[0]} longitude={f.properties.center[1]} />
        ))}
        {children}
      </MapView>
      {legend ? <View style={[s.bottomLeft, { bottom: controlsBottom }]} pointerEvents="box-none"><Legend /></View> : null}
      {onToggleBoundaries ? (
        <View style={[s.bottomRight, { bottom: controlsBottom }]} pointerEvents="box-none">
          <Pressable
            accessibilityRole="switch"
            accessibilityLabel="Mostrar límites municipales"
            accessibilityState={{ checked: Boolean(showBoundaries) }}
            onPress={onToggleBoundaries}
            style={[s.toggle, showBoundaries && { backgroundColor: t.primary }]}
          >
            <Ionicons name="layers" size={18} color={showBoundaries ? t.onPrimary : t.text} />
            <Text style={[s.toggleText, showBoundaries && { color: t.onPrimary }]}>Municipios</Text>
          </Pressable>
          {showBoundaries && municipalities ? <Text style={s.attribution}>{municipalities.attribution}</Text> : null}
        </View>
      ) : null}
    </View>
  );
});

const styles = (t: Theme) => ({
  wrap: { overflow: 'hidden' },
  map: { flex: 1 },
  bottomLeft: { position: 'absolute', left: 10 },
  bottomRight: { position: 'absolute', right: 10, alignItems: 'flex-end', gap: 4, maxWidth: '45%' },
  legend: { backgroundColor: t.surface, borderRadius: 12, borderWidth: 1, borderColor: t.border, paddingHorizontal: 10, paddingVertical: 8, maxWidth: 230, elevation: 4 },
  legendHead: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 28 },
  legendTitle: { color: t.text, fontWeight: '800', fontSize: 13 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 4 },
  legendLabel: { color: t.text, fontSize: 12, fontWeight: '700' },
  legendMeaning: { color: t.muted, fontSize: 11 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, backgroundColor: t.surface, borderRadius: 22, borderWidth: 1, borderColor: t.border, paddingHorizontal: 14, elevation: 4 },
  toggleText: { color: t.text, fontWeight: '700' },
  attribution: { color: t.muted, backgroundColor: t.surface, fontSize: 9, paddingHorizontal: 4, borderRadius: 4, textAlign: 'right' },
  nameWrap: { backgroundColor: t.surface, borderRadius: 6, borderWidth: 1, borderColor: t.boundary, paddingHorizontal: 6, paddingVertical: 2 },
  name: { color: t.text, fontSize: 10, fontWeight: '700' },
}) as const;
