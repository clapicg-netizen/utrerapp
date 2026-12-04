const relojMadrid = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export function momentoUtrera(ahora = new Date()) {
  return relojMadrid.format(ahora).split(' ');
}

export function actoVigente(acto, [fecha, hora]) {
  if (acto.fecha !== fecha) return acto.fecha > fecha;
  if (acto.estado && acto.estado !== 'confirmado') return true;
  // When no closing time is published, keep the act visible for the whole day.
  const cierres = [...(acto.horario || '').matchAll(/\d{2}:\d{2}\s*[–-]\s*(\d{2}:\d{2})/gu)];
  return !cierres.length || hora < cierres.at(-1)[1];
}
