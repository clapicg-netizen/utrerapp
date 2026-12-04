import { parse } from 'csv-parse/browser/esm/sync';
import { campos } from './modelo.mjs';

export async function leerImportacion(archivo) {
  if (!archivo || archivo.size > 2_000_000) throw new Error('Elige un CSV o JSON de hasta 2 MB.');
  const texto = (await archivo.text()).replace(/^\uFEFF/, '');
  const nombre = archivo.name.toLowerCase();
  let filas;
  if (nombre.endsWith('.json')) {
    const datos = JSON.parse(texto);
    filas = Array.isArray(datos) ? datos : datos?.actos;
  } else if (nombre.endsWith('.csv')) {
    let correcto;
    for (const delimiter of [',', ';', '\t']) {
      try {
        filas = parse(texto, { delimiter, columns: encabezados => encabezados.map(c => c.trim().toLowerCase()), skip_empty_lines: true });
        correcto = filas.length && 'titulo' in filas[0] && 'fecha' in filas[0];
        if (correcto) break;
      } catch { /* Otro separador puede ser el correcto. */ }
    }
    if (!correcto) throw new Error('El CSV necesita encabezados titulo y fecha y el mismo número de campos en cada fila.');
  }
  if (!Array.isArray(filas) || !filas.length || filas.length > 500 || filas.some(f => !f || typeof f !== 'object' || Array.isArray(f))) {
    throw new Error('Se requieren de 1 a 500 actos en un CSV o JSON.');
  }
  return filas.map(fila => Object.fromEntries(campos.map(campo => [campo, fila[campo] ?? ''])));
}
