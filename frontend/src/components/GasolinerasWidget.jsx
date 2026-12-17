import React, { useEffect, useState } from 'react';
import { Clock, ExternalLink, MapPin, RefreshCw } from 'lucide-react';
import { fuelTypes, getSavedFuelPrices, getUtreraFuelPrices, retryFuelDelay } from '../lib/fuelService';
import './GasolinerasWidget.css';

const euros = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const price = value => euros.format(value) + ' €/l';

function Station({ station, fuel, minimum }) {
  const amount = station.prices[fuel];
  const location = station.lat != null && station.lon != null
    ? station.lat + ',' + station.lon
    : [station.name, station.address, station.locality, 'Sevilla'].filter(Boolean).join(', ');
  const maps = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(location);

  return (
    <li className="fuel-station">
      <div className="fuel-station-main">
        <div>
          <h3>{station.name}</h3>
          <p className="fuel-address"><MapPin size={14} aria-hidden="true" />
            <span>{[station.address, station.locality].filter(Boolean).join(' · ')}</span>
          </p>
          <a href={maps} target="_blank" rel="noreferrer">Cómo llegar <ExternalLink size={12} aria-hidden="true" /></a>
        </div>
        <div className="fuel-station-price">
          <strong>{price(amount)}</strong>
          <small>{amount === minimum ? 'Precio más bajo' : '+' + price(amount - minimum)}</small>
        </div>
      </div>
      <details className="fuel-details">
        <summary>Horario y otros precios</summary>
        <p><Clock size={14} aria-hidden="true" /> {station.hours || 'Horario sin publicar'}</p>
        <dl>
          {fuelTypes.filter(({ id }) => id !== fuel && station.prices[id] != null).map(({ id, label }) => (
            <div key={id}><dt>{label}</dt><dd>{price(station.prices[id])}</dd></div>
          ))}
        </dl>
      </details>
    </li>
  );
}

export default function GasolinerasWidget() {
  const [fuel, setFuel] = useState('gasolina95');
  const [request, setRequest] = useState(0);
  const [data, setData] = useState(() => {
    const saved = getSavedFuelPrices();
    return saved ? { ...saved, stale: true } : null;
  });
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let canceled = false, running = false, timer, failures = 0, lastCheck = 0;
    async function consultar() {
      if (running || canceled) return;
      clearTimeout(timer);
      if (navigator.onLine === false || document.visibilityState === 'hidden') {
        setBusy(false);
        setError(true);
        timer = setTimeout(consultar, retryFuelDelay(1));
        return;
      }
      running = true;
      setBusy(true);
      try {
        const result = await getUtreraFuelPrices(controller.signal);
        if (canceled) return;
        setData(result);
        setError(false);
        failures = result.stale ? failures + 1 : 0;
      } catch {
        if (canceled) return;
        failures++;
        setError(true);
        setData(prior => prior ? { ...prior, stale: true } : null);
      } finally {
        if (!canceled) {
          running = false;
          lastCheck = Date.now();
          setBusy(false);
          timer = setTimeout(consultar, retryFuelDelay(failures));
        }
      }
    }
    function volver() {
      if (document.visibilityState !== 'hidden' && Date.now() - lastCheck >= Math.min(retryFuelDelay(failures), 30000)) {
        void consultar();
      }
    }
    const online = () => { void consultar(); };
    void consultar();
    window.addEventListener('online', online);
    document.addEventListener('visibilitychange', volver);
    return () => {
      canceled = true;
      clearTimeout(timer);
      controller.abort();
      window.removeEventListener('online', online);
      document.removeEventListener('visibilitychange', volver);
    };
  }, [request]);

  const stations = data?.stations ?? [];
  const visibleFuels = fuelTypes.filter(({ id }) =>
    id === fuel || id === 'gasolina95' || id === 'diesel' || stations.some(station => station.prices[id] != null));
  const ranked = stations.filter(station => station.prices[fuel] != null)
    .sort((a, b) => a.prices[fuel] - b.prices[fuel] || a.name.localeCompare(b.name, 'es'));
  const minimum = ranked[0]?.prices[fuel];
  const label = fuelTypes.find(item => item.id === fuel).label;
  const count = ranked.length;

  return (
    <section className="fuel-comparator" aria-label="Comparar precios de carburantes">
      <div className="fuel-toolbar">
        <div className="fuel-tabs" role="group" aria-label="Carburante">
          {visibleFuels.map(({ id, shortLabel }) => (
            <button key={id} type="button" aria-pressed={fuel === id} onClick={() => setFuel(id)}>{shortLabel}</button>
          ))}
        </div>
        <button className="fuel-refresh" type="button" aria-label="Actualizar precios" title="Actualizar precios"
          disabled={busy} onClick={() => setRequest(value => value + 1)}>
          <RefreshCw size={18} aria-hidden="true" />
        </button>
      </div>
      <div className="fuel-summary" role="status">
        {data ? <>
          {count > 0 ? <p>{count === 1 ? '1 estación' : count + ' estaciones'} · De menor a mayor precio</p>
            : <p>Sin precios publicados para {label} en Utrera.</p>}
          <small>{data.stale ? 'Última consulta oficial guardada: ' : 'Fecha de la consulta oficial: '}{data.publishedAt}</small>
          {data.stale && <p>{busy ? 'Comprobando si hay precios nuevos…' : 'Se muestran precios guardados, no en directo. Volveremos a intentar la actualización automáticamente.'}</p>}
          {!data.stale && busy && <small>Buscando actualizaciones…</small>}
        </> : busy ? <p>Consultando los precios oficiales…</p>
          : error ? <p>El Geoportal no está disponible. Se reintentará automáticamente.</p>
          : <p>Sin precios publicados para {label} en Utrera.</p>}
      </div>
      {count > 0 && (
        <>
          <div className="fuel-best">
            <div><p>Precio más bajo</p><strong>{price(minimum)}</strong></div>
            <div><p>{label}</p><strong>{ranked.filter(station => station.prices[fuel] === minimum).map(station => station.name).join(' · ')}</strong></div>
          </div>
          <ul className="fuel-stations">
            {ranked.map(station => <Station key={station.id} station={station} fuel={fuel} minimum={minimum} />)}
          </ul>
        </>
      )}
    </section>
  );
}
