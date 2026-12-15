import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Clock3, MapPin, Sparkles, TreePine } from 'lucide-react';
import { ComoLlegar, FotoSede, ubicacionActo } from './UbicacionActo';
import { categoriaActo, categorias } from './categorias.mjs';
import './Cartelera.css';
import { actoVigente, momentoUtrera } from './fechas.mjs';
import { estados, fechaVisible, ordenarActos, precioVisible } from './modelo.mjs';

const mapaPapaNoel = '/papa-noel-2026/';

function esCabalgataPapaNoel(acto) {
  return acto.campana === 'navidad-2026' && acto.fecha === '2026-12-20' &&
    acto.titulo?.trim() === 'Cabalgata de Papá Noel';
}

function ajustarSalidaPapaNoel(acto) {
  // La hora del anuncio específico sustituye a la del programa general en esta ficha.
  if (!esCabalgataPapaNoel(acto) || !['17:30', '17:30:00'].includes(acto.hora)) return acto;
  return { ...acto, hora: '17:00:00' };
}

function urlSegura(valor) {
  try {
    const url = new URL(valor);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch { return ''; }
}

function useArchivos(acto, repo) {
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
  return archivos;
}

export function ActoNavideno({ acto, repo, imagenes = {}, ensayo = false, ampliar }) {
  const archivos = useArchivos(acto, repo);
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
    {!ensayo && esCabalgataPapaNoel(acto) && acto.estado !== 'cancelado' && acto.estado !== 'aplazado' &&
      <div><a className="agenda-ruta" href={mapaPapaNoel}>
        <MapPin size={20} aria-hidden="true" />Ver recorrido de la cabalgata
      </a></div>}
    <ComoLlegar acto={acto} />
    {acto.organizador && <p>Organiza {acto.organizador}</p>}
    {acto.precio && <p>{precioVisible(acto.precio)}</p>}
    {acto.descripcion && <p className="whitespace-pre-line break-words">{acto.descripcion}</p>}
    <div className="agenda-galeria">{['cartel', 'foto'].map(campo => {
      const url = imagenes[campo] || archivos[campo];
      if (!url) return null;
      const nombre = campo === 'cartel' ? 'Cartel del acto' : 'Fotografía del acto';
      const imagen = <img src={url} alt={nombre} className="max-h-96 max-w-full rounded-xl object-contain" loading="lazy" />;
      return ampliar ? <button type="button" className="agenda-ampliar" key={campo} onClick={() => ampliar({ url, nombre })}>
        {imagen}<span>{campo === 'cartel' ? 'Ampliar cartel' : 'Ampliar fotografía'}</span>
      </button> : <React.Fragment key={campo}>{imagen}</React.Fragment>;
    })}{!acto.foto && !imagenes.foto && <FotoSede nombre={ubicacionActo(acto)?.foto} />}</div>
    {acto.comercio && <div className="flex flex-wrap items-center gap-3">
      {logo && <img className="size-10 rounded object-contain" src={logo} alt="" />}
      <strong>{acto.comercio.nombre}</strong>
      {!ensayo && <a className="underline" href={'/?vista=ficha-comercial&comercio=' + encodeURIComponent(acto.comercio.id)}>Ver ficha comercial</a>}
      {ensayo && <a className="underline" target="_blank" rel="noopener noreferrer" href={'/?vista=gestor-navidad&ficha=' + encodeURIComponent(acto.comercio.id)}>Ver ficha comercial</a>}
    </div>}
    {enlace && <a className="underline" href={enlace} target="_blank" rel="noopener noreferrer">{enlace.startsWith('https://www.giglon.com/') ? 'Consultar cartelera del Teatro' : 'Más información'}</a>}
  </article>;
}

const mes = new Intl.DateTimeFormat('es-ES', { month: 'short', timeZone: 'UTC' });

function TarjetaActo({ sesiones, repo, abrir, tema }) {
  const acto = sesiones[0];
  const archivos = useArchivos(sesiones.find(sesion => sesion.cartel || sesion.foto) || acto, repo);
  const imagen = archivos.cartel || archivos.foto;
  const grupo = acto.origen === 'oficial' ? ['oficial', 'Programa oficial'] :
    acto.comercio ? ['comercio', acto.comercio.nombre] : ['privado', 'Actividad privada'];
  return <article className="agenda-tarjeta">
    <button type="button" onClick={abrir} aria-label={'Ver detalles de ' + acto.titulo}>
      {imagen ? <div className="agenda-media"><img src={imagen} alt="" loading="lazy" decoding="async" /></div>
        : <div className={'agenda-media agenda-media--vacia' + (tema ? ' agenda-media--navidad' : '')} aria-hidden="true">
          {tema ? <><Sparkles size={24} /><TreePine size={64} strokeWidth={1.2} /><Sparkles size={20} /></> : <Sparkles size={35} />}
        </div>}
      <div className="agenda-cuerpo">
        <div className="agenda-linea">
          <time className="agenda-fecha" dateTime={acto.fecha} aria-label={fechaVisible(acto.fecha)}>
            <strong>{Number(acto.fecha.slice(8, 10))}</strong><span>{mes.format(new Date(acto.fecha + 'T00:00:00Z')).replace('.', '')}</span>
          </time>
          <div className="min-w-0">
            <h2 className="agenda-titulo">{acto.titulo}</h2>
            <div className="agenda-etiquetas">
              <span>{categorias[categoriaActo(acto)]}</span>
              <span className={'agenda-origen--' + grupo[0]}>{grupo[1]}</span>
              {!acto.campana && <span>Independiente</span>}
            </div>
          </div>
        </div>
        <div className="agenda-meta">
          {acto.lugar && <span><MapPin size={15} aria-hidden="true" />{acto.lugar}</span>}
          {sesiones.length > 1 ? <span><Clock3 size={15} aria-hidden="true" />{sesiones.length} sesiones · Ver horarios</span> : (acto.hora || acto.horario) && <span><Clock3 size={15} aria-hidden="true" />{acto.horario || acto.hora?.slice(0, 5)}</span>}
        </div>
        {acto.estado && acto.estado !== 'confirmado' && <p className="agenda-estado">{estados[acto.estado]}</p>}
        <div className="agenda-pie">
          <strong>{precioVisible(acto.precio)}</strong>
          <span>Ver detalles <ArrowUpRight size={14} aria-hidden="true" /></span>
        </div>
      </div>
    </button>
  </article>;
}

function DetalleActo({ sesiones, inicial, repo, cerrar, ensayo }) {
  const [seleccion, setSeleccion] = useState(inicial);
  const acto = sesiones.find(sesion => sesion.id === seleccion) || sesiones[0];
  const ref = useRef(null);
  const [imagen, setImagen] = useState(null);
  useEffect(() => {
    const dialogo = ref.current;
    dialogo.showModal();
    return () => dialogo.close();
  }, []);
  return <dialog ref={ref} className="agenda-detalle" aria-label={imagen?.nombre || acto.titulo}
    onCancel={event => { event.preventDefault(); if (imagen) setImagen(null); else cerrar(); }}>
    <header>
      {imagen && <button type="button" onClick={() => setImagen(null)}>Volver al acto</button>}
      <button type="button" onClick={cerrar}>Cerrar</button>
    </header>
    {imagen ? <img className="agenda-lamina" src={imagen.url} alt={imagen.nombre} /> :
      <>
        {sesiones.length > 1 && <label className="agenda-filtro-fecha agenda-sesiones">Sesión
          <select value={seleccion} onChange={event => setSeleccion(event.target.value)}>
            {sesiones.map(sesion => <option key={sesion.id} value={sesion.id}>
              {fechaVisible(sesion.fecha)}{(sesion.horario || sesion.hora) && ' · ' + (sesion.horario || sesion.hora.slice(0, 5))}
            </option>)}
          </select>
        </label>}
        <ActoNavideno acto={acto} repo={repo} ensayo={ensayo} ampliar={setImagen} />
      </>}
  </dialog>;
}

function agrupar(actos) {
  const grupos = new Map();
  for (const acto of actos) {
    const id = acto.serie || acto.id;
    if (!grupos.has(id)) grupos.set(id, []);
    grupos.get(id).push(acto);
  }
  return grupos;
}

export default function CarteleraAgenda({ repo, campanaInicial = null, tema = false, volver, ensayo = false }) {
  const [datos, setDatos] = useState(null);
  const [pdf, setPdf] = useState('');
  const [categoria, setCategoria] = useState('');
  const [fecha, setFecha] = useState('');
  const [momento, setMomento] = useState(momentoUtrera);
  useEffect(() => {
    const actualizar = () => setMomento(momentoUtrera());
    const intervalo = window.setInterval(actualizar, 15_000);
    window.addEventListener('focus', actualizar);
    return () => {
      window.clearInterval(intervalo);
      window.removeEventListener('focus', actualizar);
    };
  }, []);
  const [detalle, setDetalle] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let vigente = true;
    setDatos(null);
    setDetalle(null);
    setCategoria('');
    setFecha('');
    setPdf('');
    setError('');
    const id = campanaInicial?.id ?? null;
    Promise.all([repo.cargar(id), tema && id ? repo.cargar(null) : null]).then(([seleccion, independientes]) => {
      const resultado = { ...seleccion, actos: [...seleccion.actos, ...(independientes?.actos || [])].map(acto => ensayo ? acto : ajustarSalidaPapaNoel(acto)) };
      if (!vigente) return;
      setDatos(resultado);
      if (resultado.programa?.ruta) repo.enlace(resultado.programa.ruta).then(url => {
        if (vigente) setPdf(url);
      }).catch(() => { if (vigente) setError('El PDF no está disponible temporalmente.'); });
    }).catch(() => { if (vigente) setError('No se pudo cargar la programación.'); });
    return () => { vigente = false; };
  }, [repo, campanaInicial, tema, ensayo]);

  const [hoy] = momento;
  const actos = ordenarActos(datos?.actos || []).filter(acto => actoVigente(acto, momento));
  const filtrados = actos.filter(acto => (!categoria || categoriaActo(acto) === categoria) && (!fecha || acto.fecha === fecha));
  const series = agrupar(ordenarActos(datos?.actos || []));
  const grupos = [...agrupar(filtrados).entries()];
  const hoyActos = grupos.filter(([, sesiones]) => sesiones[0].fecha === hoy);
  const proximos = grupos.filter(([, sesiones]) => sesiones[0].fecha > hoy);
  const tarjetas = lista => lista.map(([id, sesiones]) =>
    <TarjetaActo key={id} sesiones={sesiones} repo={repo} tema={tema}
      abrir={() => setDetalle({ sesiones: series.get(id), inicial: sesiones[0].id })} />);

  return <section className="agenda-cartelera">
    {volver && <button type="button" className="agenda-volver" onClick={volver}>Volver a Agenda</button>}
    <div className={'agenda-cabecera' + (tema ? ' agenda-cabecera--navidad' : '')}>
      {tema && <TreePine className="agenda-cabecera-arbol" size={80} strokeWidth={1.1} aria-hidden="true" />}
      <h1>{campanaInicial?.titulo || 'Eventos culturales'}</h1>
      {pdf && <a href={pdf} target="_blank" rel="noopener noreferrer">Abrir programa completo (PDF)</a>}
    </div>
    {tema && <p className="agenda-aviso">Programación sujeta a modificaciones.
      {campanaInicial?.id === 'navidad-2026' && <> <a href="https://www.utrera.org/navidad-utrera-2026-2027-programacion/" target="_blank" rel="noopener noreferrer">Programa municipal</a></>}
    </p>}
    {campanaInicial?.id === 'navidad-2026' && hoy <= '2027-01-05' && <button type="button" className="agenda-aniversario"
      onClick={() => { setFecha('2027-01-05'); setCategoria(''); }}>
      <strong>50º aniversario de la Cabalgata de Reyes Magos</strong>
      <span>5 de enero · 17:30 · Salida desde Álvarez Quintero</span>
    </button>}
    {error && <p role="alert">{error}</p>}
    {!datos && !error && <p role="status">Cargando programación…</p>}
    {!!actos.length && <label className="agenda-filtro-fecha">Fecha
      <select value={fecha} onChange={event => setFecha(event.target.value)}>
        <option value="">Todas las fechas</option>
        {[...new Set(actos.map(acto => acto.fecha))].map(dia =>
          <option key={dia} value={dia}>{dia === hoy ? 'Hoy · ' : ''}{fechaVisible(dia)}</option>)}
      </select>
    </label>}
    {!!actos.length && <nav className="agenda-filtros" aria-label="Filtrar por categoría">
      {[[ '', 'Todos' ], ...Object.entries(categorias)].map(([id, nombre]) =>
        <button key={id} type="button" aria-pressed={categoria === id} onClick={() => setCategoria(id)}>{nombre}</button>)}
    </nav>}
    {datos && !actos.length && <p>No hay próximos actos publicados.</p>}
    {!!actos.length && !filtrados.length && <p role="status">No hay actos para los filtros seleccionados.</p>}
    {datos && (!fecha || fecha === hoy) && <section className="agenda-grupo" aria-label="Actos de hoy">
      <h2>Hoy</h2>
      {hoyActos.length ? <div className="agenda-rejilla">{tarjetas(hoyActos)}</div> : <p>No hay más actos para hoy.</p>}
    </section>}
    {!!proximos.length && <section className="agenda-grupo" aria-label="Próximos actos">
      <h2>Próximos actos</h2>
      <div className="agenda-rejilla">{tarjetas(proximos)}</div>
    </section>}
    {detalle && <DetalleActo sesiones={detalle.sesiones} inicial={detalle.inicial} repo={repo} cerrar={() => setDetalle(null)} ensayo={ensayo} />}
  </section>;
}
