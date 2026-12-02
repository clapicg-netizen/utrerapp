import React, { useEffect, useState } from 'react';
import { estados, fechaVisible, ordenarActos, precioVisible } from './modelo.mjs';

function urlSegura(valor) {
  try {
    const url = new URL(valor);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch { return ''; }
}

export function ActoNavideno({ acto, repo, imagenes = {}, ensayo = false }) {
  const [archivos, setArchivos] = useState({});
  const { cartel, foto } = acto;
  useEffect(() => {
    let vigente = true;
    setArchivos({});
    Promise.all(Object.entries({ cartel, foto }).map(async ([campo, ruta]) => {
      try { return [campo, await repo.enlace(ruta)]; } catch { return [campo, '']; }
    })).then(datos => { if (vigente) setArchivos(Object.fromEntries(datos)); });
    return () => { vigente = false; };
  }, [cartel, foto, repo]);
  const logo = urlSegura(acto.comercio?.logo_url);
  const enlace = urlSegura(acto.enlace);
  return <article className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
    <div className="flex flex-wrap gap-2 text-xs font-semibold">
      {!acto.campana && <span className="rounded-full bg-slate-100 px-2 py-1 text-slate-800">Evento independiente</span>}
      {acto.origen === 'oficial' && <span className="rounded-full bg-indigo-50 px-2 py-1 text-indigo-800">Programa oficial</span>}
      {acto.comercio && <span className="rounded-full bg-amber-50 px-2 py-1 text-amber-900">Establecimiento asociado</span>}
      {acto.estado !== 'confirmado' && acto.estado && <span className="rounded-full bg-rose-50 px-2 py-1 text-rose-800">{estados[acto.estado]}</span>}
    </div>
    <h3 className="text-xl font-bold">{acto.titulo || 'Acto sin título'}</h3>
    <p>{fechaVisible(acto.fecha)}{acto.hora && ' · ' + acto.hora.slice(0, 5)}</p>
    {acto.horario && <p>{acto.horario}</p>}
    {acto.lugar && <p>{acto.lugar}</p>}
    {acto.organizador && <p>Organiza {acto.organizador}</p>}
    {acto.precio && <p>{precioVisible(acto.precio)}</p>}
    {acto.descripcion && <p className="whitespace-pre-line break-words">{acto.descripcion}</p>}
    {['cartel', 'foto'].map(campo => {
      const url = imagenes[campo] || archivos[campo];
      return url && <img key={campo} src={url} alt={campo === 'cartel' ? 'Cartel del acto' : 'Fotografía del acto'} className="max-h-96 max-w-full rounded-xl object-contain" loading="lazy" />;
    })}
    {acto.comercio && <div className="flex flex-wrap items-center gap-3">
      {logo && <img className="size-10 rounded object-contain" src={logo} alt="" />}
      <strong>{acto.comercio.nombre}</strong>
      {!ensayo && <a className="underline" href={'/?vista=ficha-comercial&comercio=' + encodeURIComponent(acto.comercio.id)}>Ver ficha comercial</a>}
      {ensayo && <a className="underline" target="_blank" rel="noopener noreferrer" href={'/?vista=gestor-navidad&ficha=' + encodeURIComponent(acto.comercio.id)}>Ver ficha comercial</a>}
    </div>}
    {enlace && <a className="underline" href={enlace} target="_blank" rel="noopener noreferrer">Más información</a>}
  </article>;
}

export default function CarteleraAgenda({ repo, campanaInicial = null, tema = false, volver, ensayo = false }) {
  const [datos, setDatos] = useState(null);
  const [pdf, setPdf] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    let vigente = true;
    setDatos(null);
    setPdf('');
    setError('');
    const id = campanaInicial?.id ?? null;
    Promise.all([repo.cargar(id), tema && id ? repo.cargar(null) : null]).then(([seleccion, independientes]) => {
      const resultado = { ...seleccion, actos: [...seleccion.actos, ...(independientes?.actos || [])] };
      if (!vigente) return;
      setDatos(resultado);
      if (resultado.programa?.ruta) repo.enlace(resultado.programa.ruta).then(url => {
        if (vigente) setPdf(url);
      }).catch(() => { if (vigente) setError('El PDF no está disponible temporalmente.'); });
    }).catch(() => { if (vigente) setError('No se pudo cargar la programación.'); });
    return () => { vigente = false; };
  }, [repo, campanaInicial, tema]);

  return <section className="mx-auto max-w-3xl space-y-4 px-4 py-6 pb-24">
    {volver && <button type="button" className="underline" onClick={volver}>Volver a Agenda</button>}
    <h1 className={tema ? "rounded-2xl bg-emerald-950 p-4 text-2xl font-black text-white" : "text-2xl font-black"}>{campanaInicial?.titulo || "Eventos culturales"}</h1>
    {pdf && <a className="underline" href={pdf} target="_blank" rel="noopener noreferrer">Abrir programa completo (PDF)</a>}
    {error && <p role="alert">{error}</p>}
    {!datos && !error && <p role="status">Cargando programación…</p>}
    {datos && !datos.actos.length && <p>Todavía no hay actos publicados.</p>}
    {datos && ordenarActos(datos.actos).map(acto => <ActoNavideno key={acto.id} acto={acto} repo={repo} ensayo={ensayo} />)}
  </section>;
}
