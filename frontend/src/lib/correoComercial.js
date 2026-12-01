const parteLocal = /^[a-z\d!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z\d!#$%&'*+/=?^_`{|}~-]+)*$/i;
const dominio = /^(?:[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.)+[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/i;

export function esCorreoComercialValido(correo) {
  if (typeof correo !== 'string' || correo.length > 254) return false;
  const [local, host, extra] = correo.split('@');
  return extra === undefined && Boolean(host) && local.length <= 64 &&
    !/\s/.test(correo) && parteLocal.test(local) && dominio.test(host);
}

export function enlaceCorreoComercial(correo) {
  if (!esCorreoComercialValido(correo)) return null;
  const [local, host] = correo.split('@');
  return `mailto:${encodeURIComponent(local)}@${host}`;
}
