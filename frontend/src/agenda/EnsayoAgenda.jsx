import React, { useCallback, useState } from 'react';
import FichaComercialEstandar from '../components/FichaComercialEstandar';
import '../pages/admin/dashboard.css';
import CarteleraAgenda from './Cartelera';
import GestorAgenda from './GestorAgenda';
import { abrirAlmacenEnsayo } from './almacenEnsayo';
import { claveActo, inicioNavidad } from './modelo.mjs';

const ano = inicioNavidad();
const navidad = { id: 'navidad-' + ano, titulo: 'Programación navideña ' + ano + '/' + (ano + 1), desde: ano + '-11-01', hasta: (ano + 1) + '-01-31' };
const comercios = [{ id: 1, nombre: 'Establecimiento de ensayo', categoria: 'Comercio', logo_url: window.location.origin + '/icons/utrerapp-launch.webp', descripcion: 'Ficha de referencia para probar el enlace del acto.' }];

function crearRepositorio() {
  const urls = new Map();
  const operar = abrirAlmacenEnsayo(() => ({ actos: [], campanas: [navidad], programas: {}, archivos: {} }));
  function importar(datos, lote) {
    const claves = new Set(datos.actos.map(acto => JSON.stringify([acto.campana, claveActo(acto)])));
    for (const acto of lote) {
      const clave = JSON.stringify([acto.campana, claveActo(acto)]);
      if (claves.has(clave)) throw new Error('Acto duplicado. No se sobrescribió ningún acto.');
      claves.add(clave);
    }
    datos.actos.push(...lote.map(acto => ({ id: crypto.randomUUID(), estado: 'confirmado', revision: 1, ...acto })));
  }
  return {
    campanas: () => operar(datos => datos.campanas),
    crearCampana: campana => operar(datos => {
      if (datos.campanas.some(c => c.id === campana.id)) throw new Error('Ya existe una campaña con ese nombre.');
      datos.campanas.push(campana);
    }, true),
    cargar: (campana, gestion) => operar(datos => {
      const programa = datos.programas[campana];
      return {
        actos: datos.actos.filter(a => a.campana === campana && (gestion || a.publicado)).map(a => ({
          ...a, comercio: comercios.find(c => String(c.id) === String(a.comercio_id)),
        })),
        programa: gestion || programa?.publicado ? programa : null,
      };
    }),
    guardar: (acto, revision) => operar(datos => {
      if (revision == null) return importar(datos, [acto]);
      if (datos.actos.some(a => a.id !== acto.id && a.campana === acto.campana && claveActo(a) === claveActo(acto))) throw new Error('Acto duplicado.');
      const indice = datos.actos.findIndex(a => a.id === acto.id && a.revision === revision);
      if (indice < 0) throw new Error('El acto ha cambiado. Recarga antes de editarlo.');
      datos.actos[indice] = { ...acto, revision: revision + 1 };
    }, true),
    importar: lote => operar(datos => importar(datos, lote), true),
    eliminar: acto => operar(datos => {
      datos.actos = datos.actos.filter(a => a.id !== acto.id);
    }, true),
    async subir(prefijo, archivo) {
      if (!archivo.size || archivo.size > 5_000_000) throw new Error(archivo.name + ': límite de 5 MB.');
      const ruta = prefijo + '/' + crypto.randomUUID();
      await operar(datos => { datos.archivos[ruta] = archivo; }, true);
      return ruta;
    },
    async enlace(ruta) {
      if (!ruta) return '';
      const archivo = await operar(datos => datos.archivos[ruta]);
      if (!archivo) return '';
      if (!urls.has(ruta)) urls.set(ruta, URL.createObjectURL(archivo));
      return urls.get(ruta);
    },
    async quitarArchivos(rutas) {
      await operar(datos => { rutas.forEach(ruta => { delete datos.archivos[ruta]; }); }, true);
      rutas.forEach(ruta => { if (urls.has(ruta)) URL.revokeObjectURL(urls.get(ruta)); urls.delete(ruta); });
    },
    guardarPrograma: programa => operar(datos => { datos.programas[programa.campana] = programa; }, true),
  };
}

export default function EnsayoAgenda() {
  const [repo] = useState(crearRepositorio);
  const [campana, setCampana] = useState(navidad);
  const [seleccionInicial] = useState(() => localStorage.getItem('agenda-ensayo-campana'));
  const cambiarCampana = useCallback(valor => {
    setCampana(valor);
    localStorage.setItem('agenda-ensayo-campana', valor?.id ?? '');
  }, []);
  const [vista, setVista] = useState(false);
  const [ampliada, setAmpliada] = useState('');
  const ficha = comercios.find(c => String(c.id) === new URLSearchParams(location.search).get('ficha'));
  return <main className="agenda-ensayo mx-auto max-w-5xl space-y-4 p-4">
    <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Versión privada de ensayo. Los cambios del ensayo se conservan en este navegador.</p>
    {ficha ? <>{ampliada ? <img src={ampliada} alt="Fotografía ampliada" /> : <FichaComercialEstandar comercio={ficha} ampliarFoto={setAmpliada} />}</> : <>
      <h1 className="text-2xl font-black">Agenda Cultural</h1>
      <nav className="flex flex-wrap gap-2" aria-label="Vistas de ensayo">
        <button className="admin-button" aria-pressed={!vista} onClick={() => setVista(false)}>Gestor de eventos</button>
        <button className="admin-button" aria-pressed={vista} onClick={() => setVista(true)}>Ver programación pública</button>
      </nav>
      <div hidden={vista}><GestorAgenda repo={repo} comercios={comercios} ensayo onCampana={cambiarCampana} seleccionInicial={seleccionInicial} /></div>
      {vista && <CarteleraAgenda repo={repo} campanaInicial={campana} tema={campana?.id.startsWith('navidad-')} ensayo />}
    </>}
  </main>;
}
