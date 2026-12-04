import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { momentoUtrera } from './fechas.mjs';
import { navidadDisponible, repositorioAgenda } from './repositorio';
import './AccesoNavidad.css';

export default function AccesoNavidad({ abrir }) {
  const [campana, setCampana] = useState(null);
  useEffect(() => {
    if (!navidadDisponible) return;
    let vigente = true;
    repositorioAgenda.campanas().then(async lista => {
      const [hoy] = momentoUtrera();
      const activa = lista.find(c => c.id.startsWith('navidad-') && c.desde <= hoy && c.hasta >= hoy);
      if (!activa) return;
      const { actos } = await repositorioAgenda.cargar(activa.id);
      if (vigente && actos.some(acto => acto.fecha >= hoy)) setCampana(activa);
    }).catch(() => {});
    return () => { vigente = false; };
  }, []);
  if (!campana) return null;
  const inicio = campana.desde.slice(0, 4);
  return <button className="agenda-acceso-navidad" type="button" onClick={abrir}>
    <span className="agenda-acceso-navidad__texto">
      <strong>Vive la Navidad en Utrera</strong>
      <small>Navidad {inicio}–{Number(inicio) + 1}</small>
    </span>
    <span className="agenda-acceso-navidad__accion">Ver programación <ArrowRight size={14} aria-hidden="true" /></span>
    <svg className="agenda-acceso-navidad__arbol" viewBox="0 0 108 88" fill="none" aria-hidden="true" focusable="false">
      <path d="M62 24 46 43h8L37 59h13L29 75h64L72 59h12L67 43h9L62 24Z" fill="#235a41" stroke="#e4bd68" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M52 46q11 5 22 3M45 60q15 7 30 4M61 75v7m-8 0h16" stroke="#e4bd68" strokeWidth="1.25" strokeLinecap="round" />
      <path d="M62 5l2.4 5.9 6.3.5-4.8 4 1.5 6.1-5.4-3.3-5.4 3.3 1.5-6.1-4.8-4 6.3-.5L62 5Z" fill="#ffe3a0" />
      <path d="M27 22v10m-5-5h10m55-8v8m-4-4h8M15 53v6m-3-3h6m80-11v6m-3-3h6" stroke="#f3ce7b" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="38" cy="37" r="1.6" fill="#e4bd68" /><circle cx="95" cy="65" r="1.3" fill="#e4bd68" />
      <circle cx="61" cy="38" r="1.6" fill="#ffe3a0" /><circle cx="57" cy="57" r="1.6" fill="#ffe3a0" /><circle cx="68" cy="66" r="1.6" fill="#ffe3a0" />
    </svg>
  </button>;
}
