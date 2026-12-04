import { coordenadasMapa } from './mapas.mjs';
import { categoriaValida } from './categorias.mjs';

export const etiquetas = {
  titulo: 'Título', descripcion: 'Descripción', fecha: 'Fecha', hora: 'Hora',
  horario: 'Horario o indicaciones', lugar: 'Lugar', organizador: 'Organizador',
  coordenadas_mapa: 'Coordenadas (latitud, longitud)', precision_mapa: 'Precisión de la ubicación',
  precio: 'Precio', categoria: 'Categoría', enlace: 'Enlace externo HTTPS',
};
export const campos = Object.keys(etiquetas);
export const estados = { confirmado: 'Confirmado', aplazado: 'Aplazado', cancelado: 'Cancelado' };
export const inicioNavidad = (fecha = new Date()) => fecha.getMonth() < 2 ? fecha.getFullYear() - 1 : fecha.getFullYear();
export const slugCampana = titulo => titulo.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);

export function normalizarActo(datos) {
  return Object.fromEntries(campos.map(campo => [campo, typeof datos[campo] === 'string' || typeof datos[campo] === 'number' ? String(datos[campo]).trim() : '']));
}

export function validarActo(datos, campana) {
  const errores = [];
  if (!datos.titulo || datos.titulo.length > 200) errores.push('Título obligatorio (máximo 200 caracteres).');
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(datos.fecha) ? new Date(datos.fecha + 'T00:00:00Z') : null;
  if (!fecha || Number.isNaN(fecha.valueOf()) || fecha.toISOString().slice(0, 10) !== datos.fecha) errores.push('Fecha válida AAAA-MM-DD.');
  else if (campana && (datos.fecha < campana.desde || datos.fecha > campana.hasta)) errores.push('La fecha debe estar dentro de la campaña.');
  if (datos.hora && !/^([01]\d|2[0-3]):[0-5]\d$/.test(datos.hora)) errores.push('Hora válida HH:MM.');
  if (datos.enlace) {
    try {
      const url = new URL(datos.enlace);
      if (url.protocol !== 'https:' || url.username || url.password) throw new Error();
    } catch { errores.push('El enlace debe ser una URL HTTPS válida.'); }
  }
  if (datos.coordenadas_mapa || datos.precision_mapa) {
    if (!coordenadasMapa(datos.coordenadas_mapa) || !['verificado', 'referencia'].includes(datos.precision_mapa)) {
      errores.push('Indica coordenadas decimales válidas y selecciona su precisión.');
    }
  }
  if (datos.categoria && !categoriaValida(datos.categoria)) errores.push('Elige una categoría válida.');
  for (const [campo, limite] of Object.entries({ descripcion: 6000, horario: 180, lugar: 250, organizador: 250, precio: 120, enlace: 2000 })) {
    if (datos[campo].length > limite) errores.push(etiquetas[campo] + ' supera ' + limite + ' caracteres.');
  }
  return errores;
}

export function claveActo(acto) {
  const limpiar = valor => String(valor ?? '').trim().toLowerCase().replace(/\s+/gu, ' ');
  return JSON.stringify([limpiar(acto.titulo), acto.fecha, (acto.hora || '').slice(0, 5), limpiar(acto.lugar)]);
}

export function ordenarActos(actos) {
  return [...actos].sort((a, b) => a.fecha.localeCompare(b.fecha) ||
    (a.hora || '99:99').localeCompare(b.hora || '99:99') || a.titulo.localeCompare(b.titulo, 'es'));
}

export function fechaVisible(fecha) {
  return fecha ? new Intl.DateTimeFormat('es-ES', { dateStyle: 'full', timeZone: 'UTC' }).format(new Date(fecha + 'T00:00:00Z')) : '';
}

export function revisarImportacion(filas, existentes, campana) {
  const claves = new Set(existentes.map(claveActo));
  return filas.map(datos => {
    const acto = normalizarActo(datos);
    const errores = validarActo(acto, campana);
    if (!errores.length) {
      const clave = claveActo(acto);
      if (claves.has(clave)) errores.push('Duplicado en el archivo o en la campaña.');
      else claves.add(clave);
    }
    return { acto, errores };
  });
}

export function precioVisible(precio) {
  const original = String(precio ?? '').trim();
  if (/^(?:entrada\s+)?(?:gratis|gratuit[ao])\.?$/i.test(original) || /^(?:entrada\s+)?libre\.?$/i.test(original)) return 'Entrada gratuita';
  const match = /^(desde\s+)?(\d+(?:[.,]\d{1,2})?)\s*(?:€|euros?)?$/i.exec(original);
  if (!match) return original;
  const cantidad = Number(match[2].replace(',', '.'));
  if (!match[1] && cantidad === 0) return 'Entrada gratuita';
  const importe = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 }).format(cantidad) + '\u00a0€';
  return match[1] ? 'Desde ' + importe : importe;
}
