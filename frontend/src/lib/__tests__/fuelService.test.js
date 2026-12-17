import { getSavedFuelPrices, getUtreraFuelPrices, retryFuelDelay, validFuelData } from '../fuelService';

const response = data => ({ok: true, json: async () => data});
const never = () => new Promise(() => {});
const timing = {timeoutMs: 65, hedgeMs: 5};

test('shows government snapshot with both main fuels on an empty browser', () => {
  const snapshot = getSavedFuelPrices();
  expect(validFuelData(snapshot)).toBe(true);
  expect(snapshot.stations.filter(row => row.prices.gasolina95)).toHaveLength(13);
  expect(snapshot.stations.filter(row => row.prices.diesel)).toHaveLength(14);
});

test('exits on time even when both network providers ignore abort', async () => {
  const fetchImpl = jest.fn(never);
  const returned = await getUtreraFuelPrices(undefined, {...timing, fetchImpl});
  expect(returned.stale).toBe(true);
  expect(returned.publishedAt).toBe(getSavedFuelPrices().publishedAt);
  expect(fetchImpl).toHaveBeenCalledTimes(2);
  expect(fetchImpl.mock.calls.every(([, options]) => options.signal.aborted)).toBe(true);
});

test('rejects empty and malformed network snapshots; a later refresh replaces the old official data', async () => {
  const original = getSavedFuelPrices();
  const bad = await getUtreraFuelPrices(undefined, {...timing, fetchImpl: async () => response({...original, stations:[]})});
  expect(bad.stale).toBe(true);
  const newer = {...original, publishedAt:'17/12/2026 14:01:00'};
  const ok = await getUtreraFuelPrices(undefined, {...timing, fetchImpl: async () => response(newer)});
  expect(ok.stale).toBe(false);
  expect(getSavedFuelPrices().publishedAt).toBe(newer.publishedAt);
  const old = await getUtreraFuelPrices(undefined, {...timing, fetchImpl: async () => response(original)});
  expect(old.stale).toBe(true);
  expect(old.publishedAt).toBe(newer.publishedAt);
});

test('direct MITECO fallback validates the municipality and returns two real fuel types', async () => {
  const payload = { ResultadoConsulta:'OK', Fecha:'17/12/2026 14:02:00', ListaEESSPrecio:[
    {IDMunicipio:'6152','Tipo Venta':'P',Localidad:'UTRERA',IDEESS:'123',Rótulo:'Fixture', 'Precio Gasolina 95 E5':'1,499','Precio Gasoleo A':'1,599'},
    {IDMunicipio:'6152','Tipo Venta':'P',Localidad:'PALMAR DE TROYA (EL)',IDEESS:'456','Precio Gasolina 95 E5':'1,222','Precio Gasoleo A':'1,222'}
  ]};
  const found = await getUtreraFuelPrices(undefined,{...timing,fetchImpl:async url=>{
    if(url.startsWith('/')) throw new Error('experimental timeout');
    return response(payload);
  }});
  expect(found.stale).toBe(false);
  expect(found.stations).toHaveLength(1);
  expect(found.stations[0].prices.diesel).toBe(1.599);
});

test('an aborted or unmounted page never waits for a fetch that ignores cancellation', async () => {
  const ctrl = new AbortController();
  const call = getUtreraFuelPrices(ctrl.signal, {...timing, fetchImpl: never});
  ctrl.abort();
  await expect(call).rejects.toHaveProperty('name','AbortError');
});

test('retry delays are bounded and successful connections use a slower refresh clock', () => {
  expect([1,2,3,4,0].map(retryFuelDelay)).toEqual([30000,60000,120000,120000,300000]);
});
