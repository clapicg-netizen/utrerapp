export const categorias = {
  musica: 'Música', humor: 'Humor', cultura: 'Cultura', ocio: 'Ocio',
  infantil: 'Actividades infantiles', otros: 'Otros',
};
const normalizar = valor => String(valor ?? '').toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').trim();
export function categoriaValida(valor) {
  const clave = normalizar(valor);
  return Object.keys(categorias).find(id => id === clave || normalizar(categorias[id]) === clave) || '';
}
export function categoriaActo(acto) {
  const seleccion = categoriaValida(acto.categoria);
  if (seleccion) return seleccion;
  const texto = normalizar(acto.titulo + ' ' + (acto.descripcion || ''));
  if (/\b(infantil(?:es)?|peques|cuentacuentos|ninos|familiar(?:es)?)\b/.test(texto)) return 'infantil';
  if (/\b(humor|monologo|comedia)\b/.test(texto)) return 'humor';
  if (/\b(musica|concierto|zambomba|villancicos|flamenco|recital|orquesta)\b/.test(texto)) return 'musica';
  if (/\b(cultura|exposicion|teatro|patrimonio|lectura|museo|libro|literatura)\b/.test(texto)) return 'cultura';
  if (/\b(ocio|fiesta|feria|mercadillo|juegos|taller|cabalgata|deporte)\b/.test(texto)) return 'ocio';
  return 'otros';
}
