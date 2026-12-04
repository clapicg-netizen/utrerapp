import React, { useEffect, useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { momentoUtrera } from './fechas.mjs';
import { navidadDisponible, repositorioAgenda } from './repositorio';
import './Cartelera.css';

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
  return <button className="agenda-acceso-navidad" type="button" onClick={abrir}>
    <Sparkles size={21} aria-hidden="true" />
    <span><strong>{campana.titulo}</strong><small>Consulta los actos de hoy y los próximos días</small></span>
    <ArrowRight size={20} aria-hidden="true" />
  </button>;
}
