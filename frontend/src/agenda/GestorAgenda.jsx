import React, { useEffect, useState } from 'react';
import { Aviso, Campo, Dialogo } from '../pages/admin/Controles';
import { ActoNavideno } from './Cartelera';
import { categorias, categoriaValida } from './categorias.mjs';
import { prepararImagen } from './imagenes';
import { leerImportacion } from './importacion';
import { inicioNavidad, slugCampana, campos, estados, etiquetas, normalizarActo, ordenarActos, revisarImportacion, validarActo } from './modelo.mjs';

const nuevaFicha = () => ({ ...normalizarActo({}), origen: 'manual', estado: 'confirmado', publicado: false, comercio_id: '' });
const imagenes = ['cartel', 'foto'];
const imagenTipos = 'image/jpeg,image/png,image/webp';

function CamposActo({ datos, cambiar }) {
  return campos.map(campo => campo === 'categoria' ? <Campo key={campo} etiqueta="Categoría" aria-label="Categoría del acto"
    opciones={[[ '', 'Automática' ], ...Object.entries(categorias)]} value={categoriaValida(datos.categoria) || datos.categoria || ''}
    onChange={event => cambiar('categoria', event.target.value)} /> : campo === 'precision_mapa' ?
    <Campo key={campo} etiqueta={etiquetas[campo]} value={datos[campo] ?? ''}
      opciones={[[ '', 'Sin coordenadas propias' ], ['verificado', 'Ubicación verificada'], ['referencia', 'Punto de referencia aproximado']]}
      onChange={event => cambiar(campo, event.target.value)} /> : <Campo key={campo} etiqueta={etiquetas[campo]} value={datos[campo] ?? ''}
    type={campo === 'fecha' ? 'date' : campo === 'hora' ? 'time' : campo === 'enlace' ? 'url' : 'text'}
    placeholder={campo === 'precio' ? 'Gratis, 8,50 € o desde 5 €' : campo === 'coordenadas_mapa' ? '37.18, -5.78' : undefined}
    multilinea={campo === 'descripcion'} ancho={campo === 'descripcion'} onChange={event => cambiar(campo, event.target.value)} />);
}

function VistaActo({ acto, archivos, repo, cerrar, ensayo }) {
  const [urls, setUrls] = useState({});
  useEffect(() => {
    const enlaces = Object.fromEntries(Object.entries(archivos).map(([campo, archivo]) => [campo, URL.createObjectURL(archivo)]));
    setUrls(enlaces);
    return () => Object.values(enlaces).forEach(url => URL.revokeObjectURL(url));
  }, [archivos]);
  return <Dialogo titulo="Vista previa del acto" cerrar={cerrar}>
    <ActoNavideno acto={acto} repo={repo} imagenes={urls} ensayo={ensayo} />
  </Dialogo>;
}

function EditorActo({ ficha, campana, comercios, repo, ocupado, operar, volver, descartar, onDirty, ensayo }) {
  const [datos, setDatos] = useState({ ...ficha, hora: ficha.hora?.slice(0, 5) || '' });
  const [archivos, setArchivos] = useState({});
  const [vista, setVista] = useState(false);
  const [fechasExtra, setFechasExtra] = useState('');
  const [error, setError] = useState('');
  function cambiar(campo, valor) {
    onDirty(true);
    setDatos(actual => ({ ...actual, [campo]: valor }));
  }
  const fichaVista = { ...datos, campana: campana?.id ?? null, comercio: comercios.find(c => String(c.id) === String(datos.comercio_id)) };
  function preparar() {
    const normalizado = normalizarActo(datos);
    const errores = validarActo(normalizado, campana);
    setError(errores.join(' '));
    if (errores.length) return null;
    return normalizado;
  }
  function guardar(publicado) {
    const camposListos = preparar();
    if (!camposListos) return;
    const fechas = [camposListos.fecha, ...fechasExtra.split(/[\s,;]+/).filter(Boolean)];
    if (fechas.length > 60 || new Set(fechas).size !== fechas.length ||
      fechas.some(fecha => validarActo({ ...camposListos, fecha }, campana).length)) {
      setError('Revisa las fechas adicionales: máximo 60 en total, válidas, sin repetir y dentro de la campaña.');
      return;
    }
    operar(async () => {
      const serie = ficha.serie || (fechas.length > 1 ? crypto.randomUUID() : null);
      const id = ficha.id || crypto.randomUUID();
      const acto = { ...camposListos, categoria: categoriaValida(camposListos.categoria), id, campana: campana?.id ?? null, serie, origen: ficha.origen, publicado, estado: datos.estado,
        hora: camposListos.hora || null, comercio_id: datos.comercio_id || null,
        cartel: datos.cartel || null, foto: datos.foto || null };
      const nuevas = [];
      try {
        for (const [campo, archivo] of Object.entries(archivos)) {
          const etiqueta = campo === 'cartel' ? 'Cartel' : 'Fotografía';
          const preparado = await prepararImagen(archivo, etiqueta);
          try { acto[campo] = await repo.subir((serie ? 'series/' + serie : 'actos/' + id), preparado); }
          catch (error) { throw new Error(etiqueta + ' «' + archivo.name + '»: ' + error.message); }
          nuevas.push(acto[campo]);
        }
        if (fechas.length > 1) await repo.importar(fechas.map((fecha, i) => ({ ...acto, fecha, id: i ? crypto.randomUUID() : id })));
        else await repo.guardar(acto, ficha.revision);
      } catch (error) {
        await repo.quitarArchivos(nuevas).catch(() => {});
        throw error;
      }
      volver();
    }, publicado ? 'Acto publicado.' : 'Acto guardado como borrador.');
  }
  return <section className="admin-surface">
    <div className="admin-editor-head"><div><h2>{ficha.id ? 'Editar acto' : 'Nuevo acto'}</h2><p>{campana?.titulo || 'Evento independiente · sin campaña'}</p></div><button className="admin-button" onClick={descartar} disabled={ocupado}>Volver</button></div>
    <div className="admin-fields">
      <CamposActo datos={datos} cambiar={cambiar} />
      {!ficha.id && <Campo etiqueta="Fechas adicionales (AAAA-MM-DD, separadas por espacios o líneas)" value={fechasExtra} multilinea ancho
        onChange={event => { setFechasExtra(event.target.value); onDirty(true); }} />}
      {ficha.serie && <p>Fecha de una actuación recurrente. Los cambios se aplican solo a esta fecha.</p>}
      <Campo etiqueta="Estado de la actividad" opciones={Object.entries(estados)} value={datos.estado} onChange={event => cambiar('estado', event.target.value)} />
      {ficha.origen === 'manual' && <Campo etiqueta="Vincular ficha comercial" opciones={[[ '', 'Sin establecimiento' ], ...comercios.map(c => [String(c.id), c.nombre])]}
        value={String(datos.comercio_id || '')} onChange={event => cambiar('comercio_id', event.target.value)} />}
      {imagenes.map(campo => <div key={campo}>
        <Campo etiqueta={campo === 'cartel' ? 'Cartel' : 'Fotografía'} type="file" accept={imagenTipos} disabled={ocupado}
          onChange={event => { if (!event.target.files[0]) return; onDirty(true); setArchivos(actual => ({ ...actual, [campo]: event.target.files[0] })); }} />
        {(archivos[campo] || datos[campo]) && <button className="admin-button mt-2" onClick={() => {
          cambiar(campo, null);
          setArchivos(actual => Object.fromEntries(Object.entries(actual).filter(([clave]) => clave !== campo)));
        }} disabled={ocupado}>Quitar {campo === 'cartel' ? 'cartel' : 'fotografía'}</button>}
      </div>)}
    </div>
    {error && <p className="px-4" role="alert">{error}</p>}
    <div className="admin-editor-actions flex-wrap">
      <button className="admin-button" disabled={ocupado} onClick={() => { if (preparar()) setVista(true); }}>Previsualizar</button>
      <button className="admin-button" disabled={ocupado} onClick={() => guardar(false)}>{ficha.publicado ? 'Guardar y ocultar' : 'Guardar borrador'}</button>
      <button className="admin-button admin-primary" disabled={ocupado} onClick={() => guardar(true)}>{ficha.publicado ? 'Guardar acto publicado' : 'Publicar acto'}</button>
    </div>
    {vista && <VistaActo acto={fichaVista} archivos={archivos} repo={repo} cerrar={() => setVista(false)} ensayo={ensayo} />}
  </section>;
}

function ImportarActos({ filas, setFilas, actos, campana, ocupado, guardar }) {
  const revision = revisarImportacion(filas, actos, campana);
  return <section className="admin-surface">
    <div className="admin-editor-head"><h2>Revisar importación</h2><button className="admin-button" disabled={ocupado} onClick={() => setFilas(null)}>Descartar importación</button></div>
    <p className="px-4">Se añadirán como borradores del programa oficial. Elimina las filas duplicadas o corrige sus datos antes de guardar.</p>
    {!filas.length && <p className="p-4">No quedan filas por importar.</p>}
    {revision.map(({ acto, errores }, indice) => <details className="m-4 rounded-lg border p-3" key={indice}>
      <summary className="cursor-pointer font-semibold">{acto.titulo || 'Sin título'} · {acto.fecha || 'Sin fecha'} · {errores.length ? 'Revisar' : 'Válido'}</summary>
      {!!errores.length && <p className="mt-2 text-red-800">{errores.join(' ')}</p>}
      <div className="admin-fields">
        <CamposActo datos={acto} cambiar={(campo, valor) => setFilas(actual => actual.map((fila, i) => i === indice ? { ...fila, [campo]: valor } : fila))} />
      </div>
      <button className="admin-button" disabled={ocupado} onClick={() => setFilas(actual => actual.filter((_, i) => i !== indice))}>Descartar fila</button>
    </details>)}
    <div className="admin-editor-actions"><button className="admin-button admin-primary" disabled={ocupado || !revision.length || revision.some(f => f.errores.length)}
      onClick={() => guardar(revision.map(({ acto }) => ({ ...acto, categoria: categoriaValida(acto.categoria), campana: campana?.id ?? null, hora: acto.hora || null, origen: 'oficial', publicado: false })))}>Guardar borradores</button></div>
  </section>;
}

export default function GestorAgenda({ repo, comercios = [], onDirty = () => {}, onBusy = () => {}, ensayo = false, onCampana, seleccionInicial = null }) {
  const [campanas, setCampanas] = useState(null);
  const [campana, setCampana] = useState(undefined);
  const [nueva, setNueva] = useState(null);
  const idCampana = campana?.id ?? null;
  const [datos, setDatos] = useState(null);
  const [ficha, setFicha] = useState(null);
  const [filas, setFilas] = useState(null);
  const [pdf, setPdf] = useState(null);
  const [borrar, setBorrar] = useState(null);
  const [mensaje, setMensaje] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    let vigente = true;
    repo.campanas().then(lista => {
      if (!vigente) return;
      setCampanas(lista);
      const inicial = seleccionInicial === '' ? null : lista.find(c => c.id === seleccionInicial) || lista.find(c => c.id === 'navidad-' + inicioNavidad()) || lista[0] || null;
      setCampana(inicial);
      onCampana?.(inicial);
    }).catch(error => { if (vigente) setMensaje({ error: true, texto: error.message }); });
    return () => { vigente = false; };
  }, [repo, onCampana, seleccionInicial]);

  useEffect(() => {
    if (campana === undefined) return;
    let vigente = true;
    setDatos(null);
    repo.cargar(idCampana, true).then(resultado => { if (vigente) setDatos(resultado); })
      .catch(error => { if (vigente) setMensaje({ error: true, texto: error.message }); });
    return () => { vigente = false; };
  }, [repo, campana, idCampana]);

  async function operar(accion, texto, recargar = true) {
    if (ocupado) return;
    setOcupado(true);
    onBusy(true);
    setMensaje(null);
    try {
      await accion();
      setMensaje({ texto });
      if (recargar) setDatos(await repo.cargar(idCampana, true));
    } catch (error) { setMensaje({ error: true, texto: error.message }); }
    finally { setOcupado(false); onBusy(false); }
  }
  function cerrarFicha(guardada = false) {
    if (!guardada && !window.confirm('¿Volver a la lista sin guardar los cambios?')) return;
    setFicha(null);
    onDirty(false);
  }
  function subirPrograma() {
    operar(async () => {
      if (pdf.type !== 'application/pdf') throw new Error('Selecciona un documento PDF.');
      const ruta = await repo.subir('programas/' + idCampana, pdf);
      try { await repo.guardarPrograma({ campana: idCampana, ruta, publicado: false }); }
      catch (error) { await repo.quitarArchivos([ruta]).catch(() => {}); throw error; }
      setPdf(null);
      onDirty(false);
    }, 'PDF guardado como borrador.');
  }
  function crearCampana(event) {
    event.preventDefault();
    const id = slugCampana(nueva.titulo);
    if (!id || !nueva.desde || !nueva.hasta || nueva.hasta < nueva.desde) {
      setMensaje({ error: true, texto: 'Indica el título de la campaña y fechas válidas.' });
      return;
    }
    operar(async () => {
      const creada = { ...nueva, id, titulo: nueva.titulo.trim() };
      await repo.crearCampana(creada);
      setCampanas(await repo.campanas());
      setCampana(creada);
      onCampana?.(creada);
      setNueva(null);
      onDirty(false);
    }, 'Campaña creada.', false);
  }
  return <div className="space-y-4">
    <Aviso mensaje={mensaje} />
    {!datos && !mensaje?.error && <p role="status">Cargando campaña…</p>}
    {ficha && <EditorActo ficha={ficha} campana={campana} comercios={comercios} repo={repo} ocupado={ocupado} operar={operar}
      volver={() => cerrarFicha(true)} descartar={() => cerrarFicha()} onDirty={onDirty} ensayo={ensayo} />}
    {filas && datos && <ImportarActos filas={filas} actos={datos.actos} campana={campana} ocupado={ocupado}
      setFilas={valor => { setFilas(valor); onDirty(valor !== null); }} guardar={lote => operar(async () => {
        await repo.importar(lote); setFilas(null); onDirty(false);
      }, 'Importación guardada como borradores.')} />}
    {campanas && !ficha && !filas && <>
      <section className="admin-surface border-l-4 border-l-emerald-700" aria-labelledby="gestion-actos">
        <div className="admin-editor-head flex-wrap gap-3">
          <div>
            <h2 id="gestion-actos">Actos de Agenda Cultural</h2>
            <p>{campana ? campana.titulo : 'Eventos independientes · sin campaña'}</p>
          </div>
          <button type="button" className="admin-button w-full justify-center sm:w-auto"
            style={{ backgroundColor: '#781c3b', borderColor: '#781c3b', color: '#fff', minHeight: 44 }}
            disabled={ocupado || !datos} onClick={() => {
              if ((nueva || pdf) && !window.confirm('¿Descartar los cambios pendientes y abrir un acto nuevo?')) return;
              setNueva(null);
              setPdf(null);
              onDirty(false);
              setFicha(nuevaFicha());
            }}>+ Nuevo acto</button>
        </div>
        <div className="admin-fields">
          <Campo etiqueta="Campaña de los actos" aria-label="Campaña" opciones={[[ '', 'Eventos independientes' ], ...(campanas || []).map(c => [c.id, c.titulo])]} value={idCampana || ''}
            disabled={ocupado || Boolean(pdf || nueva)} onChange={event => {
              const siguiente = campanas.find(c => c.id === event.target.value) || null;
              setCampana(siguiente);
              onCampana?.(siguiente);
              setMensaje(null);
            }} />
        </div>
      </section>
      <section className="admin-surface" aria-labelledby="gestion-campanas">
        <div className="admin-editor-head flex-wrap gap-3">
          <div><h2 id="gestion-campanas">Campañas</h2><p>Agrupa varios actos en una programación.</p></div>
          <button type="button" className="admin-button" disabled={ocupado || Boolean(nueva || pdf)}
            onClick={() => setNueva({ titulo: '', desde: '', hasta: '' })}>Crear campaña</button>
        </div>
        {nueva && <form className="admin-fields" onSubmit={crearCampana}>
          {Object.entries({ titulo: 'Nombre de la campaña', desde: 'Desde', hasta: 'Hasta' }).map(([campo, etiqueta]) =>
            <Campo key={campo} etiqueta={etiqueta} type={campo === 'titulo' ? 'text' : 'date'} required value={nueva[campo]}
              onChange={event => { setNueva({ ...nueva, [campo]: event.target.value }); onDirty(true); }} />)}
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="admin-button admin-primary" disabled={ocupado}>Guardar campaña</button>
            <button type="button" className="admin-button" disabled={ocupado} onClick={() => { setNueva(null); onDirty(false); }}>Cancelar campaña</button>
          </div>
        </form>}
      </section>
      <section className="admin-surface" aria-labelledby="gestion-importacion">
        <div className="admin-editor-head"><div>
          <h2 id="gestion-importacion">Importar programa oficial</h2>
          <p>Revisa las filas del archivo y guárdalas como borradores.</p>
        </div></div>
        <div className="admin-fields">
          <Campo etiqueta="Importar actos del programa oficial (CSV o JSON)" accept=".csv,.json" type="file" disabled={ocupado || !datos || Boolean(nueva || pdf)}
            onChange={async event => { const archivo = event.target.files[0]; event.target.value = ''; if (!archivo) return;
              try { setFilas(await leerImportacion(archivo)); onDirty(true); setMensaje(null); }
              catch (error) { setMensaje({ error: true, texto: error.message }); }
            }} />
        </div>
        <p className="px-4 pb-4 text-sm">Campos de importación <code>{campos.join(', ')}</code>. Título y fecha son obligatorios.</p>
      </section>
      {campana && datos && <section className="admin-surface">
        <div className="admin-editor-head"><h2>Programa completo (PDF)</h2></div>
        <div className="admin-fields">
          <Campo etiqueta="Elegir PDF" type="file" accept="application/pdf" disabled={ocupado || Boolean(nueva) || datos.programa?.publicado} onChange={event => { setPdf(event.target.files[0] || null); onDirty(Boolean(event.target.files[0])); }} />
          {datos.programa?.publicado && <p>Oculta el PDF publicado antes de sustituirlo.</p>}
          <div className="flex flex-wrap items-end gap-2">
            {pdf && <button className="admin-button" disabled={ocupado} onClick={subirPrograma}>Guardar PDF como borrador</button>}
            {datos.programa && <>
              <button className="admin-button" disabled={ocupado} onClick={() => operar(async () => {
                const url = await repo.enlace(datos.programa.ruta);
                setBorrar({ url });
              }, 'PDF preparado para previsualización.')}>Previsualizar PDF</button>
              <button className="admin-button" disabled={ocupado} onClick={() => operar(() => repo.guardarPrograma({ ...datos.programa, publicado: !datos.programa.publicado }),
                datos.programa.publicado ? 'PDF oculto.' : 'PDF publicado.')}>{datos.programa.publicado ? 'Ocultar PDF' : 'Publicar PDF'}</button>
            </>}
          </div>
        </div>
      </section>}
      {datos && <section className="admin-surface space-y-3 p-4">
        <h2 className="font-bold">{campana ? "Actos de la campaña" : "Actos independientes"}</h2>
        {!datos.actos.length && <p>Aún no hay actos.</p>}
        {ordenarActos(datos.actos).map(acto => <article key={acto.id} className="flex flex-wrap items-center justify-between gap-3 border-t py-3">
          <div><h3 className="font-bold">{acto.titulo}</h3>
            <p className="text-sm">{acto.fecha} {acto.hora?.slice(0, 5)} · {acto.origen === 'oficial' ? 'Oficial' : 'Manual'} · {estados[acto.estado]} · {acto.publicado ? 'Publicado' : 'Borrador'}</p></div>
          <div className="flex flex-wrap gap-2">
            <button className="admin-button" disabled={ocupado || Boolean(nueva || pdf)} onClick={() => setFicha(acto)}>Editar {acto.titulo}</button>
            {acto.publicado && <button className="admin-button" disabled={ocupado} onClick={() => operar(() => {
              const { comercio, revision, ...resto } = acto;
              return repo.guardar({ ...resto, publicado: false }, revision);
            }, 'Acto oculto.')}>Ocultar</button>}
            <button className="admin-button admin-danger" disabled={ocupado} onClick={() => setBorrar({ acto })}>Eliminar</button>
          </div>
        </article>)}
      </section>}
    </>}
    {borrar && <Dialogo titulo={borrar.url ? 'Vista previa del PDF' : 'Eliminar acto'} cerrar={() => setBorrar(null)}>
      {borrar.url ? <a href={borrar.url} className="underline" target="_blank" rel="noopener noreferrer">Abrir PDF en otra pestaña</a> : <>
        <p>¿Eliminar «{borrar.acto.titulo}» de la programación?</p>
        <button className="admin-button admin-danger" disabled={ocupado} onClick={() => operar(async () => {
          await repo.eliminar(borrar.acto); setBorrar(null);
        }, 'Acto eliminado.')}>Confirmar eliminación</button>
      </>}
    </Dialogo>}
  </div>;
}
