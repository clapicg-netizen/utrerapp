// El Geoportal usa un identificador propio para Utrera, distinto del código INE.
const MUNICIPALITY = '6152';
// Mantener el presupuesto total por debajo de los 19 s del comparador.
const HOSTS = [
  { host: 'energia.serviciosmin.gob.es', timeoutMs: 4500 },
  { host: 'sedeaplicaciones.minetur.gob.es', timeoutMs: 2000 },
];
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

// CSV de venta pública publicado bajo CC BY 4.0 a partir de los datos del MITECO.
const OPEN_DATA = 'https://preciosgasolina.es/datos/gasolineras-hoy.csv';

function parseCsv(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (quoted && text[i + 1] === '"') { field += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && ch === ',') { row.push(field); field = ''; }
    else if (!quoted && ch === '\n') {
      row.push(field.replace(/\r$/, '')); rows.push(row); row = []; field = '';
    } else field += ch;
  }
  if (quoted) throw new Error('CSV incompleto');
  if (row.length || field) { row.push(field.replace(/\r$/, '')); rows.push(row); }
  return rows;
}

async function loadOpenData() {
  const response = await fetch(OPEN_DATA, {signal: AbortSignal.timeout(7000)});
  if (!response.ok) throw new Error('HTTP ' + response.status);
  const text = (await response.text()).replace(/^\uFEFF/, '');
  const header = text.match(/^#[^\n]*\n(?:#[^\n]*\n)*/)?.[0] || '';
  const published = header.match(/Actualizado:\s*(\d{4}-\d{2}-\d{2}T[^\s]+)/i)?.[1];
  const stamp = Date.parse(published || '');
  if (!Number.isFinite(stamp) || Date.now()-stamp > 86400000 || stamp > Date.now()+600000)
    throw new Error('Fecha del respaldo fuera de vigencia');
  const [columns, ...rows] = parseCsv(text.slice(header.length));
  const fields = {gasolina95:'gasolina_95_eur_l',diesel:'gasoleo_a_eur_l',gasolina98:'gasolina_98_eur_l',dieselPremium:'gasoleo_premium_eur_l',glp:'glp_eur_l'};
  const index = Object.fromEntries(columns.map((key,i)=>[key,i]));
  for (const key of ['municipio','codigo_ine_provincia','id_ministerio','rotulo','direccion',...Object.values(fields)]) {
    if (!(key in index)) throw new Error('CSV sin columna ' + key);
  }
  const stations = [];
  for (const row of rows) {
    const value = key => (row[index[key]] || '').trim();
    if (value('codigo_ine_provincia') !== '41' || value('municipio').toUpperCase() !== 'UTRERA' || !value('id_ministerio')) continue;
    const prices = Object.fromEntries(Object.entries(fields).map(([key,column])=>{
      const n = readNumber(value(column)); return [key,n > 0 ? n : null];
    }));
    if (!Object.values(prices).some(n=>n !== null)) continue;
    stations.push({id:value('id_ministerio'),name:value('rotulo'),address:value('direccion'),locality:value('municipio'),
      lat:readNumber(value('latitud')),lon:readNumber(value('longitud')),hours:value('abierta_24h').toLowerCase()==='si'?'24 h':'',prices});
  }
  if (!stations.length) throw new Error('Respaldo sin estaciones');
  return {success:true,source:'gasolina-hoy',publishedAt:new Intl.DateTimeFormat('es-ES',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Madrid'}).format(stamp),stations};
}

async function loadPrices() {
  for (const { host, timeoutMs } of HOSTS) {
    try {
      const response = await fetch('https://' + host + PATH + MUNICIPALITY, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const data = await response.json();
      if (data.ResultadoConsulta !== 'OK' || !Array.isArray(data.ListaEESSPrecio)) {
        throw new Error('Respuesta no válida');
      }
      const stations = data.ListaEESSPrecio.map(normalizeStation).filter(Boolean);
      if (!stations.length) throw new Error('Respuesta sin estaciones públicas');
      return {
        success: true,
        publishedAt: data.Fecha || null,
        stations,
      };
    } catch (error) {
      console.warn('Geoportal MITECO', host, error.message);
    }
  }
  try { return await loadOpenData(); } catch (error) {
    console.warn('Respaldo de carburantes', error.message);
    return null;
  }
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ success: false, error: 'Método no permitido' });
  }

  const prices = await loadPrices();
  if (!prices) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(503).json({ success: false, error: 'Geoportal no disponible' });
  }
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=120');
  return res.status(200).json(prices);
};
