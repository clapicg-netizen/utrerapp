import React, { useEffect, useState } from 'react';
import CarteleraAgenda from './Cartelera';
import { inicioNavidad } from './modelo.mjs';
import { repositorioAgenda } from './repositorio';

export default function AgendaPublica({ navidad = false, volver, repo = repositorioAgenda }) {
  const [campanas, setCampanas] = useState([]);
  const [seleccion, setSeleccion] = useState(navidad ? undefined : null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let vigente = true;
    repo.campanas().then(lista => {
      if (!vigente) return;
      setCampanas(lista);
      if (navidad) setSeleccion(lista.find(c => c.id === 'navidad-' + inicioNavidad()) ?? lista.find(c => c.id.startsWith('navidad-')));
    }).catch(() => { if (vigente) setError(true); });
    return () => { vigente = false; };
  }, [navidad, repo]);
  if (navidad && !seleccion) return <section className="mx-auto max-w-3xl space-y-3 p-5">
    <button className="underline" onClick={volver}>Volver a Agenda</button>
    <h1 className="text-xl font-bold">Programación navideña</h1>
    <p>{error ? 'No se pudo consultar la campaña.' : 'La campaña todavía no está disponible.'}</p>
  </section>;
  return <>
    {!navidad && !!campanas.length && <label className="mx-auto block max-w-3xl px-4 pt-5">
      Campaña <select className="rounded border bg-white p-2" value={seleccion?.id || ''}
        onChange={event => setSeleccion(campanas.find(c => c.id === event.target.value) || null)}>
        <option value="">Eventos independientes</option>
        {campanas.map(c => <option value={c.id} key={c.id}>{c.titulo}</option>)}
      </select>
    </label>}
    <CarteleraAgenda repo={repo} campanaInicial={seleccion} tema={seleccion?.id.startsWith('navidad-')} volver={volver} />
  </>;
}
