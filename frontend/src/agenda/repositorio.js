import { supabase } from '../lib/supabaseClient';

const bucket = 'agenda-eventos';
const tipos = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' };
export const ensayoNavidad = process.env.REACT_APP_NAVIDAD_ENSAYO === 'true' &&
  !/^(?:www\.)?utrerapp\.com$/.test(window.location.hostname);
export const navidadDisponible = /^(?:www\.)?utrerapp\.com$/.test(window.location.hostname) ||
  (ensayoNavidad && process.env.REACT_APP_SUPABASE_URL === 'https://bkpusgqsatyymqbisjcv.supabase.co');

async function resultado(peticion) {
  const { data, error } = await peticion;
  if (error?.code === '23505') throw new Error('Ya hay un acto con el mismo título, fecha, hora y lugar. No se sobrescribió ningún acto.');
  if (error) throw new Error(error.message);
  return data;
}

async function cargar(campana, gestion = false) {
  let programa = supabase.from('agenda_programas').select('*');
  if (campana) programa = programa.eq('campana', campana);
  if (!gestion) {
    programa = programa.eq('publicado', true);
  }
  async function leerActos() {
    const filas = [];
    const pagina = 250;
    for (let offset = 0; ; offset += pagina) {
      let actos = supabase.from('agenda_actos').select('*,comercio:comercios_utrera(id,nombre,logo_url)');
      actos = campana ? actos.eq('campana', campana) : actos.is('campana', null);
      if (!gestion) actos = actos.eq('publicado', true);
      const datos = await resultado(actos.order('fecha').order('id').range(offset, offset + pagina - 1));
      filas.push(...datos);
      if (datos.length < pagina) return filas;
    }
  }
  const [filas, pdf] = await Promise.all([leerActos(), campana ? resultado(programa.maybeSingle()) : Promise.resolve(null)]);
  return { actos: filas, programa: pdf };
}

async function subir(prefijo, archivo) {
  const extension = tipos[archivo.type];
  if (!extension || !archivo.size || archivo.size > 5_000_000) throw new Error('Formato admitido: JPG, PNG, WebP o PDF de hasta 5 MB.');
  const ruta = prefijo + '/' + crypto.randomUUID() + '.' + extension;
  await resultado(supabase.storage.from(bucket).upload(ruta, archivo, { contentType: archivo.type, upsert: false }));
  return ruta;
}

export const repositorioAgenda = {
  campanas: () => resultado(supabase.from('agenda_campanas').select('id,titulo,desde,hasta').order('desde', { ascending: false })),
  crearCampana: campana => resultado(supabase.from('agenda_campanas').insert(campana)),
  cargar,
  subir,
  quitarArchivos: async rutas => { if (rutas.length) await resultado(supabase.storage.from(bucket).remove(rutas)); },
  async enlace(ruta) {
    return ruta ? (await resultado(supabase.storage.from(bucket).createSignedUrl(ruta, 300))).signedUrl : '';
  },
  async guardar(acto, revision) {
    if (revision == null) return resultado(supabase.from('agenda_actos').insert(acto));
    const { id, origen, campana, ...campos } = acto;
    const actualizado = await resultado(supabase.from('agenda_actos').update({ ...campos, revision: revision + 1 })
      .eq('id', id).eq('revision', revision).select('id').maybeSingle());
    if (!actualizado) throw new Error('Otro administrador cambió este acto. Recarga la campaña antes de guardar.');
  },
  async importar(actos) { await resultado(supabase.from('agenda_actos').insert(actos)); },
  async eliminar(acto) {
    const eliminado = await resultado(supabase.from('agenda_actos').delete().eq('id', acto.id).eq('revision', acto.revision).select('id').maybeSingle());
    if (!eliminado) throw new Error('El acto cambió desde que se abrió. Recarga antes de eliminar.');
  },
  async guardarPrograma(programa) {
    await resultado(supabase.from('agenda_programas').upsert(programa, { onConflict: 'campana' }));
  },
};
