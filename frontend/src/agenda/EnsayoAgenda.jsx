import React, { useState } from 'react';
import FichaComercialEstandar from '../components/FichaComercialEstandar';
import '../pages/admin/dashboard.css';
import CarteleraAgenda from './Cartelera';
import GestorAgenda from './GestorAgenda';
import { claveActo, inicioNavidad } from './modelo.mjs';

const ano = inicioNavidad();
const navidad = { id: 'navidad-' + ano, titulo: 'Programación navideña ' + ano + '/' + (ano + 1), desde: ano + '-11-01', hasta: (ano + 1) + '-01-31' };
const comercios = [{ id: 1, nombre: 'Establecimiento de ensayo', categoria: 'Comercio', logo_url: window.location.origin + '/icons/utrerapp-launch.webp', descripcion: 'Ficha de referencia para probar el enlace del acto.' }];

function crearRepositorio() {
  let actos = [];
  let campanas = [navidad];
  const programas = new Map();
  const archivos = new Map();
  function importar(lote) {
    const claves = new Set(actos.map(acto => JSON.stringify([acto.campana, claveActo(acto)])));
    for (const acto of lote) {
      const clave = JSON.stringify([acto.campana, claveActo(acto)]);
      if (claves.has(clave)) throw new Error('Acto duplicado. No se sobrescribió ningún acto.');
      claves.add(clave);
    }
    actos = [...actos, ...lote.map(acto => ({ id: crypto.randomUUID(), estado: 'confirmado', revision: 1, ...acto }))];
  }
  return {
    async campanas() { return campanas; },
    async crearCampana(campana) {
      if (campanas.some(c => c.id === campana.id)) throw new Error('Ya existe una campaña con ese nombre.');
      campanas = [...campanas, campana];
    },
    async cargar(campana, gestion) {
      const programa = programas.get(campana);
      return {
        actos: actos.filter(a => a.campana === campana && (gestion || a.publicado)).map(a => ({
          ...a, comercio: comercios.find(c => String(c.id) === String(a.comercio_id)),
        })),
        programa: gestion || programa?.publicado ? programa : null,
      };
    },
    async guardar(acto, revision) {
      if (revision == null) return importar([acto]);
      if (actos.some(a => a.id !== acto.id && a.campana === acto.campana && claveActo(a) === claveActo(acto))) throw new Error('Acto duplicado.');
      actos = actos.map(a => a.id === acto.id ? { ...acto, revision: revision + 1 } : a);
    },
    async importar(lote) { importar(lote); },
    async eliminar(acto) { actos = actos.filter(a => a.id !== acto.id); },
    async subir(prefijo, archivo) {
      if (!archivo.size || archivo.size > 5_000_000) throw new Error('Elige un archivo de hasta 5 MB.');
      const ruta = prefijo + '/' + crypto.randomUUID();
      archivos.set(ruta, URL.createObjectURL(archivo));
      return ruta;
    },
    async enlace(ruta) { return archivos.get(ruta) || ''; },
    async quitarArchivos(rutas) {
      rutas.forEach(ruta => { if (archivos.has(ruta)) URL.revokeObjectURL(archivos.get(ruta)); archivos.delete(ruta); });
    },
    async guardarPrograma(programa) { programas.set(programa.campana, programa); },
  };
}

export default function EnsayoAgenda() {
  const [repo] = useState(crearRepositorio);
  const [campana, setCampana] = useState(navidad);
  const [vista, setVista] = useState(false);
  const [ampliada, setAmpliada] = useState('');
  const ficha = comercios.find(c => String(c.id) === new URLSearchParams(location.search).get('ficha'));
  return <main className="mx-auto max-w-5xl space-y-4 p-4">
    <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Versión privada de ensayo. Los cambios se guardan en memoria hasta recargar la página.</p>
    {ficha ? <>{ampliada ? <img src={ampliada} alt="Fotografía ampliada" /> : <FichaComercialEstandar comercio={ficha} ampliarFoto={setAmpliada} />}</> : <>
      <h1 className="text-2xl font-black">Agenda Cultural</h1>
      <nav className="flex flex-wrap gap-2" aria-label="Vistas de ensayo">
        <button className="admin-button" aria-pressed={!vista} onClick={() => setVista(false)}>Gestor de eventos</button>
        <button className="admin-button" aria-pressed={vista} onClick={() => setVista(true)}>Ver programación pública</button>
      </nav>
      <div hidden={vista}><GestorAgenda repo={repo} comercios={comercios} ensayo onCampana={setCampana} /></div>
      {vista && <CarteleraAgenda repo={repo} campanaInicial={campana} tema={campana?.id.startsWith('navidad-')} ensayo />}
    </>}
  </main>;
}
