import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { subirArchivoComercio } from '../lib/comerciosService';
import MotorInventario from './MotorInventario';
import { enlaceExterno, fotoMotor, leerMotor } from './repository';

const inicial = { comercio_id: '', nombre: '', anio: '', caracteristicas: '', kilometraje: '', disponibilidad: 'sin_confirmar', precio: '', foto_url: '', ficha_url: '', publicado: false };
const estados = {
  sin_confirmar: 'Sin confirmar',
  disponible: 'Disponible',
  reservado: 'Reservado',
  vendido: 'Vendido',
};
const tiposFoto = ['image/jpeg', 'image/png', 'image/webp'];
const campo = 'block w-full rounded-lg border border-slate-300 p-2';

export default function MotorAdmin({ adminId, onDirty, onBusy, abrirComercios, editarConcesionario }) {
  const client = useQueryClient();
  const consulta = useQuery({ queryKey: ['admin', 'motor', adminId], queryFn: ({ signal }) => leerMotor({ gestion: true, signal }) });
  const [ficha, setFicha] = useState(null);
  const [filtros, setFiltros] = useState({ texto: '', concesionario: '', disponibilidad: '', publicacion: '' });
  const [archivo, setArchivo] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [cambios, setCambios] = useState(false);
  const [mensaje, setMensaje] = useState('');
  function cambiar(event) {
    const { name, value, checked, type } = event.target;
    if (name === 'foto_url') setArchivo(null);
    setFicha(actual => ({
      ...actual,
      [name]: type === 'checkbox' ? checked : value,
      ...(name === 'disponibilidad' && value === 'vendido' ? { publicado: false } : {}),
    }));
    marcarCambios(true);
  }
  function marcarCambios(valor) {
    setCambios(valor);
    onDirty(valor);
  }

  function marcarGuardado(valor) {
    setGuardando(valor);
    onBusy(valor);
  }

  function cargarFicha(vehiculo = null) {
    setArchivo(null);
    setFicha(vehiculo && {
      ...vehiculo,
      anio: vehiculo.anio ?? '',
      kilometraje: vehiculo.kilometraje ?? '',
      precio: vehiculo.precio ?? '',
      caracteristicas: vehiculo.caracteristicas ?? '',
      foto_url: vehiculo.foto_url ?? '',
      ficha_url: vehiculo.ficha_url ?? '',
    });
    marcarCambios(false);
  }

  function elegirFoto(event) {
    const foto = event.target.files[0];
    event.target.value = '';
    if (!foto) return;
    if (!tiposFoto.includes(foto.type) || foto.size > 5 * 1024 * 1024) {
      setMensaje('Elige una imagen JPG, PNG o WebP de hasta 5 MB.');
      return;
    }
    setArchivo(foto);
    marcarCambios(true);
    setMensaje('');
  }

  async function actualizarListados() {
    await Promise.all([
      client.invalidateQueries({ queryKey: ['admin', 'motor'] }),
      client.invalidateQueries({ queryKey: ['motor'] }),
    ]);
  }

  async function operar(operacion, confirmacion, errorMensaje) {
    marcarGuardado(true);
    setMensaje('');
    try {
      const { error } = await operacion.select('id').single();
      if (error) throw error;
      setMensaje(confirmacion);
      await actualizarListados();
    } catch {
      setMensaje(errorMensaje);
    } finally {
      marcarGuardado(false);
    }
  }

  function eliminar(vehiculo) {
    if (!window.confirm(`¿Eliminar definitivamente «${vehiculo.nombre}»?`)) return;
    return operar(supabase.from('motor_vehiculos').delete().eq('id', vehiculo.id),
      'Vehículo eliminado.', 'No se pudo eliminar el vehículo. Comprueba tus permisos e inténtalo de nuevo.');
  }

  function actualizar(id, datos, mensajeExito) {
    return operar(supabase.from('motor_vehiculos').update(datos).eq('id', id),
      mensajeExito, 'No se pudo actualizar el vehículo. Vuelve a intentarlo.');
  }

  function abrirEditor(vehiculo) {
    setMensaje('');
    cargarFicha(vehiculo);
    window.scrollTo(0, 0);
  }

  function volver() {
    if (cambios && !window.confirm('Hay cambios sin guardar. ¿Quieres descartarlos?')) return;
    cargarFicha();
    setMensaje('');
    window.scrollTo(0, 0);
  }

  async function guardar(event) {
    event.preventDefault();
    const { id, ...datos } = ficha;
    const nombre = datos.nombre.trim();
    let foto = archivo ? '' : fotoMotor(datos.foto_url.trim());
    const enlace = enlaceExterno(datos.ficha_url.trim());
    if (!nombre || (!archivo && datos.foto_url.trim() && !foto) || (datos.ficha_url.trim() && !enlace)) {
      setMensaje('Revisa el nombre y utiliza enlaces HTTPS válidos.');
      return;
    }
    marcarGuardado(true);
    setMensaje('');
    try {
      if (archivo) {
        const subida = await subirArchivoComercio(archivo, adminId);
        if (!subida.success) {
          setMensaje('No se pudo subir la fotografía. Comprueba el archivo y vuelve a intentarlo.');
          return;
        }
        foto = subida.url;
        setArchivo(null);
        setFicha(actual => ({ ...actual, foto_url: foto }));
      }
      const registro = {
        ...datos, nombre, caracteristicas: datos.caracteristicas.trim() || null,
        anio: datos.anio === '' ? null : Number(datos.anio),
        kilometraje: datos.kilometraje === '' ? null : Number(datos.kilometraje),
        precio: datos.precio === '' ? null : Number(datos.precio),
        foto_url: foto || null, ficha_url: enlace || null,
      };
      const tabla = supabase.from('motor_vehiculos');
      const operacion = id ? tabla.update(registro).eq('id', id) : tabla.insert(registro);
      const { error } = await operacion.select('id').single();
      if (error) throw error;
      cargarFicha();
      setMensaje('Vehículo guardado.');
      await actualizarListados();
    } catch {
      setMensaje('No se pudo guardar el vehículo. Comprueba los datos y vuelve a intentarlo.');
    } finally {
      marcarGuardado(false);
    }
  }

  if (consulta.isPending) return <p role="status">Cargando vehículos…</p>;
  if (consulta.isError) return <p role="alert">No se pudo cargar Motor. <button type="button" onClick={() => consulta.refetch()}>Reintentar</button></p>;
  const { comercios, vehiculos } = consulta.data;
  if (!ficha) return <div className="grid gap-3">
    {mensaje && <p role="status">{mensaje}</p>}
    <MotorInventario comercios={comercios} vehiculos={vehiculos} estados={estados} filtros={filtros}
      setFiltros={setFiltros} ocupado={guardando} nuevo={() => abrirEditor(inicial)} editar={abrirEditor}
      actualizar={actualizar} eliminar={eliminar} abrirComercios={abrirComercios} editarConcesionario={editarConcesionario} />
  </div>;

  return <section className="admin-surface admin-editor">
    <div className="admin-editor-head">
      <h2>{ficha.id ? 'Editar vehículo' : 'Añadir vehículo'}</h2>
      <button type="button" className="admin-button" disabled={guardando} onClick={volver}>Volver al listado</button>
    </div>
      <form className="grid gap-4 p-4" onSubmit={guardar}>
        <fieldset className="grid gap-3 md:grid-cols-2" disabled={guardando}>
          <label>Establecimiento <select name="comercio_id" className={campo} value={ficha.comercio_id} onChange={cambiar} required>
            <option value="">Selecciona un establecimiento</option>
            {comercios.map(comercio => <option key={comercio.id} value={comercio.id}>{comercio.nombre}</option>)}
          </select></label>
          <label>Modelo <input name="nombre" className={campo} value={ficha.nombre} onChange={cambiar} required maxLength={160} /></label>
          <label>Características <textarea name="caracteristicas" className={campo} value={ficha.caracteristicas} onChange={cambiar} maxLength={500} /></label>
          <label>Año <input name="anio" className={campo} value={ficha.anio} onChange={cambiar} type="number" min="1886" max="9999" step="1" /></label>
          <label>Kilometraje (km) <input name="kilometraje" className={campo} value={ficha.kilometraje} onChange={cambiar} type="number" min="0" max="2147483647" step="1" /></label>
          <label>Precio en euros <input name="precio" className={campo} value={ficha.precio} onChange={cambiar} type="number" min="0" max="99999999.99" step=".01" /></label>
          <label>Enlace a la fotografía <input name="foto_url" className={campo} value={ficha.foto_url} onChange={cambiar} maxLength={2048} /></label>
          <label>Subir fotografía <input type="file" className={campo} accept={tiposFoto.join(",")} onChange={elegirFoto} /></label>
          {archivo && <p>Fotografía seleccionada: {archivo.name}</p>}
          <label>Enlace a la ficha del concesionario <input name="ficha_url" className={campo} value={ficha.ficha_url} onChange={cambiar} type="url" maxLength={2048} /></label>
          <label>Disponibilidad <select name="disponibilidad" className={campo} value={ficha.disponibilidad} onChange={cambiar}>
            {Object.entries(estados).map(([id, nombre]) => <option key={id} value={id}>{nombre}</option>)}
          </select></label>
          <label><input disabled={ficha.disponibilidad === 'vendido'} name="publicado" type="checkbox" checked={ficha.publicado} onChange={cambiar} /> Mostrar en el escaparate</label>
        </fieldset>
        <footer className="admin-editor-actions">
          <button type="button" className="admin-button" disabled={guardando} onClick={volver}>Cancelar</button>
          <button type="submit" className="admin-button admin-primary" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar vehículo'}</button>
        </footer>
      </form>
    {mensaje && <p role="status" className="px-4 pb-4">{mensaje}</p>}
  </section>;
}
