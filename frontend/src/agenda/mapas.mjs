export function coordenadasMapa(valor) {
  if (typeof valor !== 'string' || !/^-?\d{1,3}(?:\.\d{1,10})?,\s*-?\d{1,3}(?:\.\d{1,10})?$/.test(valor.trim())) return null;
  const [latitud, longitud] = valor.split(',').map(Number);
  if (Math.abs(latitud) > 90 || Math.abs(longitud) > 180) return null;
  return { latitud, longitud };
}

export function enlacesMapa(mapa) {
  if (!mapa || !['verificado', 'referencia'].includes(mapa.estado_geo)) return null;
  const coordenadas = coordenadasMapa(mapa.latitud + ',' + mapa.longitud);
  if (!coordenadas) return null;
  const destino = encodeURIComponent(coordenadas.latitud + ',' + coordenadas.longitud);
  return {
    ruta: 'https://www.google.com/maps/dir/?api=1&destination=' + destino,
    mapa: 'https://www.google.com/maps/search/?api=1&query=' + destino,
  };
}
