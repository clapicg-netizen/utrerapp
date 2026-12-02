import React, { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import Cartelera from './Cartelera';
import GestorAgenda from './GestorAgenda';
import { crearRepositorioAgenda } from './crearRepositorio';
import '../pages/admin/dashboard.css';

const clave = process.env.REACT_APP_AGENDA_PRUEBAS_KEY;
const cliente = clave && createClient('https://bkpusgqsatyymqbisjcv.supabase.co', clave, {
  auth: { storageKey: 'utrerapp-agenda-pruebas-auth', detectSessionInUrl: false },
});
const repo = cliente && crearRepositorioAgenda(cliente);
export const repoPublico = clave && crearRepositorioAgenda(createClient('https://bkpusgqsatyymqbisjcv.supabase.co', clave, {
  auth: { storageKey: 'utrerapp-agenda-pruebas-publica', persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
}));

export default function AgendaSupabase() {
  const [sesion, setSesion] = useState(undefined);
  const [permisos, setPermisos] = useState(null);
  const [campana, setCampana] = useState(null);
  const [cartelera, setCartelera] = useState(false);
  const [comercios, setComercios] = useState([]);
  const [ocupado, setOcupado] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const usuario = sesion?.user.id;

  useEffect(() => {
    if (!cliente) return;
    const { data: { subscription } } = cliente.auth.onAuthStateChange((_, siguiente) => {
      setSesion(siguiente);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!usuario) {
      setPermisos(null);
      setComercios([]);
      return;
    }
    let vigente = true;
    async function verificar() {
      const { data, error } = await cliente.rpc('es_admin_comercios_utrera');
      if (!vigente) return;
      setPermisos({ usuario, autorizado: data === true && !error });
      if (error) setMensaje('No se pudieron comprobar los permisos.');
      if (data === true && !error) {
        const { data: filas } = await cliente.from('comercios_utrera').select('id,nombre,logo_url').order('nombre');
        if (vigente) setComercios(filas ?? []);
      }
    }
    verificar();
    return () => { vigente = false; };
  }, [usuario]);

  async function entrar(evento) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const campos = new FormData(formulario);
    setOcupado(true);
    setMensaje('');
    try {
      const { error } = await cliente.auth.signInWithPassword({
        email: campos.get('correo').trim(),
        password: campos.get('contrasena'),
      });
      if (error) setMensaje('No se pudo iniciar sesión en utrerapp-pruebas. Comprueba tus credenciales de pruebas.');
      else formulario.reset();
    } catch {
      setMensaje('No se pudo conectar con Supabase de pruebas. Vuelve a intentarlo.');
    } finally {
      setOcupado(false);
    }
  }

  async function salir() {
    const { error } = await cliente.auth.signOut({ scope: 'local' });
    setMensaje(error ? 'No se pudo cerrar la sesión.' : '');
    if (!error) setCartelera(false);
  }

  return <main className="agenda-ensayo mx-auto max-w-5xl space-y-4 p-4">
    <h1 className="text-2xl font-black">Agenda Cultural</h1>
    <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Versión privada conectada a Supabase de pruebas · utrerapp-pruebas</p>
    {!cliente ? <p role="alert">Falta la configuración de Supabase de pruebas.</p>
      : sesion === undefined || (usuario && permisos?.usuario !== usuario) ? <p role="status">Comprobando acceso…</p>
      : !usuario ? <form className="max-w-sm space-y-3" onSubmit={entrar}>
        <label className="block">Correo electrónico<input name="correo" type="email" autoComplete="email" required className="block w-full rounded border p-2" /></label>
        <label className="block">Contraseña<input name="contrasena" type="password" autoComplete="current-password" required className="block w-full rounded border p-2" /></label>
        <button type="submit" className="admin-button" disabled={ocupado}>{ocupado ? 'Entrando…' : 'Iniciar sesión'}</button>
      </form>
      : <>
        <nav className="flex flex-wrap gap-2" aria-label="Vistas de pruebas">
          {permisos.autorizado && <>
            <button type="button" className="admin-button" aria-pressed={!cartelera} onClick={() => setCartelera(false)}>Gestor de eventos</button>
            <button type="button" className="admin-button" aria-pressed={cartelera} disabled={guardando} onClick={() => setCartelera(true)}>Ver programación pública</button>
          </>}
          <button type="button" className="admin-button" disabled={guardando} onClick={salir}>Cerrar sesión</button>
        </nav>
        {permisos.autorizado ? <>
          <div hidden={cartelera}><GestorAgenda repo={repo} comercios={comercios} onCampana={setCampana} onBusy={setGuardando} /></div>
          {cartelera && <Cartelera repo={repoPublico} campanaInicial={campana} tema={campana?.id.startsWith('navidad-')} />}
        </> : <p>Esta cuenta no tiene acceso al gestor de pruebas.</p>}
      </>}
    {mensaje && <p role="alert">{mensaje}</p>}
  </main>;
}
