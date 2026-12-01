import React, { useState } from 'react';
import { CarFront, Plus } from 'lucide-react';
import { motorUrl } from './Motor';
import { formatoEuros, fotoMotor } from './repository';

const campo = 'block w-full rounded-lg border border-slate-300 bg-white p-2';
const numero = new Intl.NumberFormat('es-ES');
const normalizar = texto => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function Miniatura({ url, className = '' }) {
  const [fallida, setFallida] = useState(false);
  return <span className={`grid h-14 w-20 shrink-0 place-items-center overflow-hidden rounded-lg bg-slate-100 text-slate-500 ${className}`}>
    {url && !fallida
      ? <img src={url} alt="" className="h-full w-full object-cover" loading="lazy" onError={() => setFallida(true)} />
      : <CarFront size={22} aria-hidden="true" />}
  </span>;
}

export default function MotorInventario({
  comercios, vehiculos, estados, filtros, setFiltros, ocupado, nuevo, editar, actualizar, eliminar, abrirComercios, editarConcesionario,
}) {
  const nombres = new Map(comercios.map(c => [String(c.id), c.nombre]));
  const publicados = vehiculos.filter(v => v.publicado).length;
  const indicadores = [
    ['Concesionarios asociados', comercios.length, 'text-blue-800'],
    ['Total de vehículos', vehiculos.length, 'text-slate-900'],
    ['Publicados', publicados, 'text-green-800'],
    ['Ocultos', vehiculos.length - publicados, 'text-amber-800'],
    ['Vendidos', vehiculos.filter(v => v.disponibilidad === 'vendido').length, 'text-rose-800'],
  ];
  const consulta = normalizar(filtros.texto.trim());
  const filtrados = vehiculos.filter(v =>
    (!filtros.concesionario || String(v.comercio_id) === filtros.concesionario) &&
    (!filtros.disponibilidad || v.disponibilidad === filtros.disponibilidad) &&
    (!filtros.publicacion || filtros.publicacion === (v.publicado ? 'publicado' : 'oculto')) &&
    normalizar(`${v.nombre} ${nombres.get(String(v.comercio_id)) || ''}`).includes(consulta)
  );
  function filtrar(event) {
    const { name, value } = event.target;
    setFiltros(actual => ({ ...actual, [name]: value }));
  }
  return <div className="grid gap-5">
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-5">
      {indicadores.map(([etiqueta, total, color]) => <div key={etiqueta} className="admin-surface rounded-xl border border-slate-200 p-4">
        <dt className="text-sm font-medium text-slate-600">{etiqueta}</dt>
        <dd className={`mt-1 text-2xl font-bold tabular-nums ${color}`}>{total}</dd>
      </div>)}
    </dl>
    <section className="admin-surface rounded-xl border border-slate-200 p-4" aria-labelledby="motor-concesionarios">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="motor-concesionarios" className="text-lg font-bold">Concesionarios</h2>
        <button type="button" className="admin-button" disabled={ocupado} onClick={abrirComercios}>Abrir Comercios</button>
      </div>
      {comercios.length ? <ul className="mt-3 grid gap-3 xl:grid-cols-2">
        {comercios.map(c => {
          const total = vehiculos.filter(v => String(v.comercio_id) === String(c.id)).length;
          const imagen = fotoMotor(c.logo_url) || fotoMotor(c.portada_url);
          return <li key={c.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 p-3">
            <Miniatura key={imagen} url={imagen} />
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold">{c.nombre}</h3>
              <p className="text-sm text-slate-600">{total} {total === 1 ? 'vehículo' : 'vehículos'}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="admin-button" disabled={ocupado} onClick={() => editarConcesionario(c.id)} aria-label={`Editar ficha de ${c.nombre}`}>Editar ficha</button>
              <a className="admin-button" href={motorUrl + '#motor-comercio-' + c.id}>Ver escaparate</a>
            </div>
          </li>;
        })}
      </ul> : <p className="mt-3 text-slate-600">Asigna la categoría Motor a una ficha comercial para incorporar un concesionario.</p>}
    </section>
    <section className="admin-surface min-w-0 rounded-xl border border-slate-200" aria-labelledby="motor-inventario">
      <div className="grid gap-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="motor-inventario" className="text-lg font-bold">Vehículos</h2>
          <button type="button" className="admin-button admin-primary" disabled={ocupado || !comercios.length} onClick={nuevo}><Plus size={18} aria-hidden="true" /> Añadir vehículo</button>
        </div>
        <div className="grid gap-3 text-sm sm:grid-cols-2 xl:grid-cols-4">
          <label>Buscar vehículos <input name="texto" type="search" className={campo} placeholder="Marca, modelo o concesionario" value={filtros.texto} onChange={filtrar} /></label>
          <label>Concesionario <select name="concesionario" className={campo} value={filtros.concesionario} onChange={filtrar}>
            <option value="">Todos</option>{comercios.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select></label>
          <label>Disponibilidad <select name="disponibilidad" className={campo} value={filtros.disponibilidad} onChange={filtrar}>
            <option value="">Todas</option>{Object.entries(estados).map(([id, estado]) => <option key={id} value={id}>{estado}</option>)}
          </select></label>
          <label>Publicación <select name="publicacion" className={campo} value={filtros.publicacion} onChange={filtrar}>
            <option value="">Todos</option><option value="publicado">Publicados</option><option value="oculto">Ocultos</option>
          </select></label>
        </div>
      </div>
      {filtrados.length ? <div className="overflow-x-auto border-t border-slate-200" tabIndex={0} role="region" aria-label="Tabla de vehículos">
        <table className="w-full min-w-[980px] text-left text-sm">
          <thead className="bg-slate-50 text-slate-700"><tr>
            {['Foto', 'Marca y modelo', 'Concesionario', 'Año', 'Kilometraje', 'Precio', 'Disponibilidad', 'Publicación', 'Acciones'].map(t => <th key={t} scope="col" className="px-3 py-3">{t}</th>)}
          </tr></thead>
          <tbody>{filtrados.map(v => <tr key={v.id} className="border-t border-slate-200 hover:bg-slate-50">
            <td className="px-3 py-3"><Miniatura key={v.foto_url} url={fotoMotor(v.foto_url)} /></td>
            <th scope="row" className="px-3 py-3 font-semibold">{v.nombre}</th>
            <td className="px-3 py-3">{nombres.get(String(v.comercio_id)) || 'Sin escaparate'}</td>
            <td className="px-3 py-3">{v.anio ?? '—'}</td>
            <td className="whitespace-nowrap px-3 py-3">{v.kilometraje == null ? '—' : `${numero.format(v.kilometraje)} km`}</td>
            <td className="whitespace-nowrap px-3 py-3">{v.precio == null ? 'Consultar' : formatoEuros(v.precio)}</td>
            <td className="px-3 py-3">{estados[v.disponibilidad]}</td>
            <td className="px-3 py-3"><span className={`rounded-full px-2 py-1 text-xs font-semibold ${v.publicado ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-700'}`}>{v.publicado ? 'Publicado' : 'Oculto'}</span></td>
            <td className="px-3 py-3"><div className="flex min-w-[155px] flex-wrap gap-x-3 gap-y-2">
              <button type="button" className="text-blue-800 underline" disabled={ocupado} onClick={() => editar(v)}>Editar</button>
              <button type="button" className="text-blue-800 underline disabled:text-slate-400" disabled={ocupado || v.disponibilidad === 'vendido'} onClick={() => actualizar(v.id, { publicado: !v.publicado }, v.publicado ? 'Vehículo ocultado.' : 'Vehículo publicado.')}>{v.publicado ? 'Ocultar' : 'Publicar'}</button>
              {v.disponibilidad !== 'vendido' && <button type="button" className="text-slate-700 underline" disabled={ocupado} onClick={() => actualizar(v.id, { disponibilidad: 'vendido', publicado: false }, 'Vehículo marcado como vendido.')}>Marcar como vendido</button>}
              <button type="button" className="text-red-700 underline" disabled={ocupado} onClick={() => eliminar(v)}>Eliminar</button>
            </div></td>
          </tr>)}</tbody>
        </table>
      </div> : <p className="border-t border-slate-200 p-4 text-slate-600">{vehiculos.length ? 'Ningún vehículo coincide con los filtros.' : 'Todavía no hay vehículos registrados.'}</p>}
    </section>
  </div>;
}
