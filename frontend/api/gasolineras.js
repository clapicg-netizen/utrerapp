// El Geoportal usa un identificador propio para Utrera, distinto del código INE.
const MUNICIPALITY = '6152';
const HOSTS = ['energia.serviciosmin.gob.es', 'sedeaplicaciones.minetur.gob.es'];
const FETCH_LIMIT_MS = 14500;
const HEDGE_MS = 1600;
let lastValid = null;
let inFlight = null;
const PATH = '/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/FiltroMunicipio/';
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

function normalizeStation(raw) {
  const locality = raw.Localidad?.trim();
  // El catálogo aún asigna esta localidad a Utrera. El Palmar es un municipio independiente.
  if (raw.IDMunicipio !== MUNICIPALITY || raw['Tipo Venta'] !== 'P'
    || locality?.toUpperCase() === 'PALMAR DE TROYA (EL)' || !raw.IDEESS) return null;

  const prices = Object.fromEntries(Object.entries(PRICE_FIELDS).map(([fuel, field]) => {
    const value = readNumber(raw[field]);
    return [fuel, value > 0 ? value : null];
  }));

  if (Object.values(prices).every(value => value === null)) return null;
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
}

function normalizeResponse(data) {
  if (data?.ResultadoConsulta !== 'OK' || !Array.isArray(data.ListaEESSPrecio) ||
      !/^\d{2}\/\d{2}\/\d{4} \d{1,2}:\d{2}:\d{2}$/.test(data.Fecha)) {
    throw new Error('Respuesta no válida');
  }
  const stations = data.ListaEESSPrecio.map(r => r && normalizeStation(r)).filter(Boolean);
  if (!['gasolina95','diesel'].every(fuel => stations.some(station => station.prices[fuel] > 0))) {
    throw new Error('Respuesta incompleta para Utrera');
  }
  return { success: true, publishedAt: data.Fecha, stations };
}

function stamp(value) {
  const [d, m, y, h, min, sec] = value.match(/\d+/g).map(Number);
  return Date.UTC(y, m - 1, d, h, min, sec);
}

function loadPrices() {
  const controller = new AbortController();
  return new Promise(resolve => {
    let remaining = 2, done = false, secondary = false, limit, hedge;
    const finish = value => {
      if (done) return;
      done = true;
      clearTimeout(limit);
      clearTimeout(hedge);
      controller.abort();
      resolve(value);
    };
    const tryHost = async host => {
      try {
        const response = await fetch('https://' + host + PATH + MUNICIPALITY, {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        finish(normalizeResponse(await response.json()));
      } catch (error) {
        if (done) return;
        console.warn('Geoportal MITECO', host, error.message);
        remaining--;
        if (!remaining) finish(null);
        else startSecondary();
      }
    };
    const startSecondary = () => {
      if (secondary || done) return;
      secondary = true;
      void tryHost(HOSTS[1]);
    };
    limit = setTimeout(() => {
      console.warn('Geoportal MITECO: tiempo máximo de consulta agotado');
      finish(null);
    }, FETCH_LIMIT_MS);
    hedge = setTimeout(startSecondary, HEDGE_MS);
    void tryHost(HOSTS[0]);
  });
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ success: false, error: 'Método no permitido' });
  }

  if (!inFlight) inFlight = loadPrices().finally(() => { inFlight = null; });
  const prices = await inFlight;
  if (prices && (!lastValid || stamp(prices.publishedAt) >= stamp(lastValid.publishedAt))) {
    lastValid = prices;
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=90, stale-while-revalidate=90');
    return res.status(200).json({ ...prices, stale: false });
  }
  res.setHeader('Cache-Control', 'no-store');
  if (lastValid) return res.status(200).json({ ...lastValid, stale: true });
  return res.status(503).json({ success: false, error: 'Geoportal no disponible' });
};
