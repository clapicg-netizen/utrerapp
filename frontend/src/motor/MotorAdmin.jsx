import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { enlaceExterno, fotoMotor, leerMotor } from './repository';

const inicial = { comercio_id: '', nombre: '', caracteristicas: '', precio: '', foto_url: '', ficha_url: '', publicado: false };
const campo = 'block w-full rounded-lg border border-slate-300 p-2';

export default function MotorAdmin() {
  const client = useQueryClient();
  const consulta = useQuery({ queryKey: ['admin', 'motor'], queryFn: ({ signal }) => leerMotor({ gestion: true, signal }) });
  const [ficha, setFicha] = useState(inicial);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  function cambiar(event) {
    const { name, value, checked, type } = event.target;
    setFicha(actual => ({ ...actual, [name]: type === 'checkbox' ? checked : value }));
  }
  async function actualizarListados() {
    await Promise.all([
      client.invalidateQueries({ queryKey: ['admin', 'motor'] }),
      client.invalidateQueries({ queryKey: ['motor'] }),
    ]);
  }

  async function eliminar() {
    if (!window.confirm(`¿Eliminar definitivamente «${ficha.nombre}»? Puedes ocultarlo desmarcando «Mostrar en el escaparate».`)) return;
    setGuardando(true);
    setMensaje('');
    try {
      const { error } = await supabase.from('motor_vehiculos').delete().eq('id', ficha.id).select('id').single();
      if (error) throw error;
      setFicha(inicial);
      setMensaje('Vehículo eliminado.');
      await actualizarListados();
    } catch {
      setMensaje('No se pudo eliminar el vehículo. Comprueba tus permisos e inténtalo de nuevo.');
    } finally {
      setGuardando(false);
    }
  }

  async function guardar(event) {
    event.preventDefault();
    const { id, ...datos } = ficha;
    const nombre = datos.nombre.trim();
    const foto = fotoMotor(datos.foto_url.trim());
    const enlace = enlaceExterno(datos.ficha_url.trim());
    if (!nombre || (datos.foto_url.trim() && !foto) || (datos.ficha_url.trim() && !enlace)) {
      setMensaje('Revisa el nombre y utiliza enlaces HTTPS válidos.');
      return;
    }
    const registro = {
      ...datos, nombre, caracteristicas: datos.caracteristicas.trim() || null,
      precio: datos.precio === '' ? null : Number(datos.precio), foto_url: foto || null, ficha_url: enlace || null,
    };
    setGuardando(true);
    setMensaje('');
    try {
      const tabla = supabase.from('motor_vehiculos');
      const operacion = id ? tabla.update(registro).eq('id', id) : tabla.insert(registro);
      const { error } = await operacion.select('id').single();
      if (error) throw error;
      setFicha(inicial);
      setMensaje('Vehículo guardado.');
      await actualizarListados();
    } catch {
      setMensaje('No se pudo guardar el vehículo. Comprueba los datos y vuelve a intentarlo.');
    } finally {
      setGuardando(false);
    }
  }

  if (consulta.isPending) return <p role="status">Cargando vehículos…</p>;
  if (consulta.isError) return <p role="alert">No se pudo cargar Motor. <button type="button" onClick={() => consulta.refetch()}>Reintentar</button></p>;
  const { comercios, vehiculos } = consulta.data;
  return <section className="grid gap-5">
    <p>Gestiona las fichas de los establecimientos en Comercios con la categoría Motor.</p>
    <a className="underline" href="/?vista=motor">Abrir el escaparate de Motor</a>
    {vehiculos.length > 0 && <ul className="grid gap-2">
      {vehiculos.map(vehiculo => <li key={vehiculo.id}>
        <button type="button" className="text-left underline" disabled={guardando} onClick={() => {
          setMensaje('');
          setFicha({ ...vehiculo, precio: vehiculo.precio ?? '', caracteristicas: vehiculo.caracteristicas ?? '',
            foto_url: vehiculo.foto_url ?? '', ficha_url: vehiculo.ficha_url ?? '' });
        }}>{vehiculo.nombre} · {comercios.find(comercio => comercio.id === vehiculo.comercio_id)?.nombre || 'Sin escaparate'} · {vehiculo.publicado ? 'Publicado' : 'Oculto'}</button>
      </li>)}
    </ul>}
    {comercios.length === 0 ? <p>Añade primero un establecimiento de categoría Motor.</p> :
      <form className="grid max-w-xl gap-3" onSubmit={guardar}>
        <h2 className="text-lg font-bold">{ficha.id ? 'Editar vehículo' : 'Añadir vehículo'}</h2>
        <fieldset className="grid gap-3" disabled={guardando}>
          <label>Establecimiento <select name="comercio_id" className={campo} value={ficha.comercio_id} onChange={cambiar} required>
            <option value="">Selecciona un establecimiento</option>
            {comercios.map(comercio => <option key={comercio.id} value={comercio.id}>{comercio.nombre}</option>)}
          </select></label>
          <label>Modelo <input name="nombre" className={campo} value={ficha.nombre} onChange={cambiar} required maxLength={160} /></label>
          <label>Características <textarea name="caracteristicas" className={campo} value={ficha.caracteristicas} onChange={cambiar} maxLength={500} /></label>
          <label>Precio en euros <input name="precio" className={campo} value={ficha.precio} onChange={cambiar} type="number" min="0" max="99999999.99" step=".01" /></label>
          <label>Enlace a la fotografía <input name="foto_url" className={campo} value={ficha.foto_url} onChange={cambiar} maxLength={2048} /></label>
          <label>Enlace a la ficha del concesionario <input name="ficha_url" className={campo} value={ficha.ficha_url} onChange={cambiar} type="url" maxLength={2048} /></label>
          <label><input name="publicado" type="checkbox" checked={ficha.publicado} onChange={cambiar} /> Mostrar en el escaparate</label>
          <div className="flex flex-wrap gap-3">
            <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white">Guardar vehículo</button>
            {ficha.id && <>
              <button type="button" onClick={() => { setFicha(inicial); setMensaje(''); }}>Cancelar edición</button>
              <button type="button" className="rounded-lg border border-red-300 px-3 py-2 font-semibold text-red-800" onClick={eliminar}>Eliminar vehículo</button>
            </>}
          </div>
        </fieldset>
      </form>}
    <p role="status">{mensaje}</p>
  </section>;
}
