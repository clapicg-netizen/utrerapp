import React from 'react';
import { MapPin } from 'lucide-react';
import datos from './navidadUbicaciones.json';

export function ubicacionActo(acto) {
  const ficha = datos.sesiones[acto.id];
  return acto.campana === 'navidad-2026' && ficha?.lugar === acto.lugar ? ficha : null;
}

export function ComoLlegar({ acto }) {
  const mapa = ubicacionActo(acto)?.mapa;
  if (!mapa) return null;
  const referencia = mapa.estado_geo === 'referencia';
  const destino = encodeURIComponent(mapa.latitud + ',' + mapa.longitud);
  return <div className="agenda-ubicacion">
    <a className="inline-flex items-center gap-2 underline" target="_blank" rel="noopener noreferrer"
      href={'https://www.google.com/maps/dir/?api=1&destination=' + destino}>
      <MapPin size={17} aria-hidden="true" />{referencia ? 'Cómo llegar al punto de referencia' : 'Cómo llegar'}
    </a>
    <p>{referencia ? 'Punto de referencia' : mapa.etiqueta_mapa}{mapa.direccion && ' · ' + mapa.direccion}</p>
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
