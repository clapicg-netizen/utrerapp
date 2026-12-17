import officialSnapshot from './fuelOfficialSnapshot.json';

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

const CACHE = 'utrerapp:gasolineras:ultima-consulta-miteco:v1';
export const REQUEST_LIMIT_MS = 17000;
export const retryFuelDelay = failures => failures ? Math.min(120000, 30000 * 2 ** (failures - 1)) : 300000;

export function officialStamp(value) {
  const match = /^(\d\d)\/(\d\d)\/(\d{4}) (\d\d):(\d\d):(\d\d)$/.exec(value || '');
  if (!match) return 0;
  const [, d, m, y, h, min, sec] = match;
  const t = Date.UTC(+y, +m - 1, +d, +h, +min, +sec);
  const a = new Date(t);
  return a.getUTCDate() === +d && a.getUTCMonth() === +m - 1 && a.getUTCFullYear() === +y &&
    a.getUTCHours() === +h && a.getUTCMinutes() === +min && a.getUTCSeconds() === +sec ? t : 0;
}

export function validFuelData(data) {
  return data?.success === true && officialStamp(data.publishedAt) > 0 && Array.isArray(data.stations) &&
    data.stations.length > 0 && data.stations.length <= 100 &&
    data.stations.every(s => s && s.id != null && typeof s.name === 'string' &&
      ['address', 'locality', 'hours'].every(k => s[k] == null || typeof s[k] === 'string') &&
      ['lat', 'lon'].every(k => s[k] == null || Number.isFinite(s[k])) &&
      s.prices && Object.keys(PRICE_FIELDS).every(k => s.prices[k] == null ||
        (Number.isFinite(s.prices[k]) && s.prices[k] > 0))) &&
    ['gasolina95', 'diesel'].every(k => data.stations.some(s => s.prices[k] > 0));
}

let lastInMemory;
export function getSavedFuelPrices() {
  let saved;
  try { saved = JSON.parse(localStorage.getItem(CACHE)); } catch {}
  return [lastInMemory, saved, officialSnapshot].filter(validFuelData)
    .sort((a, b) => officialStamp(b.publishedAt) - officialStamp(a.publishedAt))[0] || null;
}

function remember(data) {
  lastInMemory = data;
  try { localStorage.setItem(CACHE, JSON.stringify(data)); } catch {}
}

export function getUtreraFuelPrices(signal, options = {}) {
  const network = options.fetchImpl || fetch;
  const timeoutMs = options.timeoutMs ?? REQUEST_LIMIT_MS;
  const hedgeMs = options.hedgeMs ?? 1600;
  const controller = new AbortController();
  return new Promise((resolve, reject) => {
    let finished = false, startedDirect = false, remaining = 2, limit, hedge;
    let stale = getSavedFuelPrices();
    function finish(value, failed = false) {
      if (finished) return;
      finished = true;
      clearTimeout(limit);
      clearTimeout(hedge);
      signal?.removeEventListener('abort', canceled);
      controller.abort();
      if (failed) reject(value);
      else resolve(value);
    }
    function exhausted() {
      if (stale) finish({ ...stale, stale: true });
      else finish(new Error('El Geoportal no ha respondido a tiempo'), true);
    }
    function canceled() {
      const error = new Error('Consulta cancelada');
      error.name = 'AbortError';
      finish(error, true);
    }
    function done(result, direct = false) {
      if (finished) return;
      remaining -= 1;
      if (validFuelData(result)) {
        const newer = !stale || officialStamp(result.publishedAt) >= officialStamp(stale.publishedAt);
        if (newer && result.stale !== true) {
          const saved = { success: true, publishedAt: result.publishedAt, stations: result.stations };
          remember(saved);
          finish({ ...saved, stale: false });
          return;
        }
        if (newer) {
          stale = result;
          remember({ success: true, publishedAt: result.publishedAt, stations: result.stations });
        }
      }
      if (!direct) startDirect();
      if (remaining === 0) exhausted();
    }
    async function fetchJson(url, init) {
      const response = await network(url, {
        ...init, signal: controller.signal, headers: { Accept: 'application/json' },
      });
      if (!response.ok) throw new Error('No se pudo consultar la fuente oficial');
      return response.json();
    }
    function startDirect() {
      if (startedDirect || finished) return;
      startedDirect = true;
      fetchJson(OFFICIAL_URL, { credentials: 'omit', referrerPolicy: 'no-referrer' })
        .then(normalizeOfficial).then(result => done(result, true), () => done(null, true));
    }
    if (signal?.aborted) { canceled(); return; }
    signal?.addEventListener('abort', canceled, { once: true });
    limit = setTimeout(exhausted, timeoutMs);
    hedge = setTimeout(startDirect, hedgeMs);
    fetchJson(process.env.REACT_APP_GASOLINERAS_API_URL || '/api/gasolineras')
      .then(result => done(result), () => done(null));
  });
}
