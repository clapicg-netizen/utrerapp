export const fuelTypes = [
  { id: 'gasolina95', label: 'Gasolina 95 E5', shortLabel: 'Gasolina 95' },
  { id: 'diesel', label: 'Diésel A', shortLabel: 'Diésel A' },
  { id: 'gasolina98', label: 'Gasolina 98 E5', shortLabel: 'Gasolina 98' },
  { id: 'dieselPremium', label: 'Diésel premium', shortLabel: 'Diésel premium' },
  { id: 'glp', label: 'GLP', shortLabel: 'GLP' },
];

const MUNICIPALITY = '6152';
const OFFICIAL_URL = 'https://energia.serviciosmin.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/FiltroMunicipio/' + MUNICIPALITY;
const PRICE_FIELDS = {
  gasolina95: 'Precio Gasolina 95 E5',
  diesel: 'Precio Gasoleo A',
  gasolina98: 'Precio Gasolina 98 E5',
  dieselPremium: 'Precio Gasoleo Premium',
  glp: 'Precio Gases licuados del petróleo',
};

function readNumber(value) {
  if (value == null || !String(value).trim()) return null;
  const number = Number(String(value).replace(',', '.'));
  return Number.isFinite(number) ? number : null;
}

function normalizeOfficial(data) {
  if (data?.ResultadoConsulta !== 'OK' || !Array.isArray(data.ListaEESSPrecio)
    || !/^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}:\d{2}$/.test(data.Fecha)) {
    throw new Error('Respuesta inválida del Geoportal');
  }
  const stations = data.ListaEESSPrecio.map(raw => {
    const locality = raw?.Localidad?.trim();
    if (raw?.IDMunicipio !== MUNICIPALITY || raw['Tipo Venta'] !== 'P'
      || locality?.toUpperCase() === 'PALMAR DE TROYA (EL)' || !raw.IDEESS) return null;
    const prices = Object.fromEntries(Object.entries(PRICE_FIELDS).map(([id, field]) => {
      const amount = readNumber(raw[field]);
      return [id, amount > 0 ? amount : null];
    }));
    if (Object.values(prices).every(amount => amount === null)) return null;
    return {
      id: raw.IDEESS,
      name: raw.Rótulo?.trim() || 'Estación de servicio',
      address: raw.Dirección?.trim() || '',
      locality,
      hours: raw.Horario?.trim() || '',
      lat: readNumber(raw.Latitud),
      lon: readNumber(raw['Longitud (WGS84)']),
      prices,
    };
  }).filter(Boolean);
  if (!stations.length) throw new Error('El Geoportal no ha devuelto estaciones de Utrera');
  return { success: true, publishedAt: data.Fecha, stations };
}

async function onlyJson(url, options) {
  const response = await fetch(url, { ...options, headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error('No se pudo consultar el Geoportal');
  return response.json();
}

export async function getUtreraFuelPrices(signal) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  else signal?.addEventListener('abort', abort, { once: true });
  const request = { signal: controller.signal };
  // El Geoportal admite CORS. Desde algunas regiones del servidor no responde,
  // por lo que el navegador consulta directamente sin credenciales ni ubicación.
  const official = onlyJson(OFFICIAL_URL, { ...request, credentials: 'omit', referrerPolicy: 'no-referrer' })
    .then(normalizeOfficial);
  let timer;
  const after = new Promise(resolve => { timer = setTimeout(resolve, 4000); });
  const failed = official.then(() => after, () => undefined);
  const fallback = Promise.race([after, failed]).then(async () => {
    if (controller.signal.aborted) throw new Error('Consulta cancelada');
    const data = await onlyJson(process.env.REACT_APP_GASOLINERAS_API_URL || '/api/gasolineras', request);
    if (!data?.success || !Array.isArray(data.stations) || !data.stations.length || !data.publishedAt) {
      throw new Error('Respuesta inválida');
    }
    return data;
  });
  try {
    return await Promise.any([official, fallback]);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
    controller.abort();
  }
}
