import React from 'react';
import { MapPin } from 'lucide-react';
import { coordenadasMapa, enlacesMapa } from './mapas.mjs';
import datos from './navidadUbicaciones.json';

export function ubicacionActo(acto) {
  const ficha = datos.sesiones[acto.id];
  return acto.campana === 'navidad-2026' && ficha?.lugar === acto.lugar ? ficha : null;
}

export function ComoLlegar({ acto }) {
  const coordenadas = coordenadasMapa(acto.coordenadas_mapa);
  const mapa = coordenadas && acto.precision_mapa
    ? { ...coordenadas, estado_geo: acto.precision_mapa }
    : ubicacionActo(acto)?.mapa;
  const enlaces = enlacesMapa(mapa);
  if (!enlaces) return null;
  const referencia = mapa.estado_geo === 'referencia';
  return <div className="agenda-ubicacion">
    <a className="agenda-ruta" href={enlaces.ruta} aria-describedby={'precision-mapa-' + (acto.id || 'nuevo')}>
      <MapPin size={20} aria-hidden="true" />Cómo llegar
    </a>
    <p id={'precision-mapa-' + (acto.id || 'nuevo')}>
      <strong>{referencia ? 'Punto de referencia aproximado' : 'Ubicación verificada'}</strong>
      {mapa.etiqueta_mapa && mapa.etiqueta_mapa !== 'Ubicación' && ' · ' + mapa.etiqueta_mapa}
      {mapa.direccion && ' · ' + mapa.direccion}
    </p>
    <a className="agenda-pin" href={enlaces.mapa}>Ver punto en Google Maps</a>
  </div>;
}

export function FotoSede({ nombre }) {
  const foto = datos.creditos[nombre];
  if (!foto) return null;
  return <figure className="agenda-foto-sede">
    <img src={process.env.PUBLIC_URL + '/agenda/' + foto.archivo} alt={foto.lugar} loading="lazy"
      width={foto.ancho} height={foto.alto} />
    <figcaption>
      <strong>Fotografía del lugar · {foto.lugar}</strong>
      <span><a href={foto.fuente} target="_blank" rel="noopener noreferrer">{foto.autor} · Original</a>
        {' · '}<a href={foto.licencia_url} target="_blank" rel="noopener noreferrer">{foto.licencia}</a>
        {' · Redimensionada y convertida a WebP.'}</span>
    </figcaption>
  </figure>;
}
