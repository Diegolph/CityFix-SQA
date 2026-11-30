import L from 'leaflet';

export function pinIcon(color: string, glyph = '') {
  const el = document.createElement('div');
  el.className = 'map-pin';
  el.style.setProperty('--pin', color);
  const inner = document.createElement('span');
  inner.setAttribute('aria-hidden', 'true');
  inner.textContent = glyph;
  el.appendChild(inner);
  return L.divIcon({ html: el, className: 'map-pin-wrap', iconSize: [30, 40], iconAnchor: [15, 39], popupAnchor: [0, -36] });
}

export function addBaseLayers(map: L.Map) {
  const streets = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);
  const satellite = L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    { maxZoom: 19, attribution: 'Imágenes &copy; Esri' },
  );
  L.control.layers({ Calles: streets, Satélite: satellite }, undefined, { position: 'topright' }).addTo(map);
}

function button(title: string, text: string, onClick: () => void) {
  const control = new L.Control({ position: 'bottomright' });
  control.onAdd = () => {
    const b = L.DomUtil.create('button', 'map-button leaflet-bar');
    b.type = 'button';
    b.title = title;
    b.setAttribute('aria-label', title);
    b.textContent = text;
    L.DomEvent.disableClickPropagation(b);
    L.DomEvent.on(b, 'click', onClick);
    return b;
  };
  return control;
}

export function addControls(map: L.Map, container: HTMLElement) {
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  L.control.scale({ imperial: false }).addTo(map);

  let me: L.CircleMarker | null = null;
  button('Mi ubicación', '◎', () => map.locate({ setView: true, maxZoom: 16, enableHighAccuracy: true })).addTo(map);
  map.on('locationfound', (e: L.LocationEvent) => {
    me?.remove();
    me = L.circleMarker(e.latlng, { radius: 8, color: '#fff', weight: 3, fillColor: '#1f6feb', fillOpacity: 1 })
      .bindTooltip('Estás aquí')
      .addTo(map);
  });

  map.on('locationerror', () => {
    L.popup().setLatLng(map.getCenter()).setContent('No se pudo obtener tu ubicación. Revisa el permiso del navegador.').openOn(map);
  });

  button('Pantalla completa', '⛶', () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void container.requestFullscreen?.();
  }).addTo(map);
}

/** Leaflet no se entera solo de que su contenedor cambió de tamaño. */
export function keepSized(map: L.Map, el: HTMLElement) {
  if (typeof ResizeObserver === 'undefined') return () => {};
  const observer = new ResizeObserver(() => map.invalidateSize());
  observer.observe(el);
  return () => observer.disconnect();
}
