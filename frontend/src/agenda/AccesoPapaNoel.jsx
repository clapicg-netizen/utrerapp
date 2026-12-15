import React from 'react';
import { ArrowRight } from 'lucide-react';
import './AccesoNavidad.css';

const expires = Date.parse('2026-12-21T00:00:00+01:00');
export default function AccesoPapaNoel() {
  if (Date.now() >= expires) return null;
  return (
    <a className="agenda-acceso-navidad" href="/papa-noel-2026/" aria-label="Ver el recorrido de la cabalgata de Papá Noel">
      <span className="agenda-acceso-navidad__texto">
        <strong>Recorrido de Papá Noel</strong><small>Domingo 20 de diciembre · 17:00</small>
      </span>
      <span className="agenda-acceso-navidad__accion">Ver mapa <ArrowRight size={14} aria-hidden="true" /></span>
    </a>
  );
}
