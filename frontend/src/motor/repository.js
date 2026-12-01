import { supabase } from '../lib/supabaseClient';

export async function leerMotor({ gestion = false, signal } = {}) {
  let comercios = supabase.from('comercios_utrera')
    .select('id,nombre,subcategoria,descripcion,direccion,telefono,whatsapp,portada_url,web_url' + (gestion ? ',logo_url' : ''))
    .eq('categoria', 'Motor').order('nombre');
  let vehiculos = supabase.from('motor_vehiculos').select('*').order('id');
  if (!gestion) vehiculos = vehiculos.eq('publicado', true);
  if (signal) {
    comercios = comercios.abortSignal(signal);
    vehiculos = vehiculos.abortSignal(signal);
  }
  const [directorio, catalogo] = await Promise.all([comercios, vehiculos]);
  if (directorio.error) throw directorio.error;
  if (catalogo.error) throw catalogo.error;
  return { comercios: directorio.data, vehiculos: catalogo.data };
}

export function enlaceExterno(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
}

export function fotoMotor(value) {
  return typeof value === 'string' && /^\/motor\/[a-z\d-]+\.webp$/.test(value)
    ? value : enlaceExterno(value);
}

export function formatoEuros(precio) {
  const [entero, decimales] = Number(precio).toFixed(2).split('.');
  const agrupado = entero.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${agrupado}${decimales === '00' ? '' : ',' + decimales} €`;
}
