import React, { useEffect, useState } from "react";
import { Newspaper, Clock, ArrowLeft, ExternalLink, Tv } from "lucide-react";

const MEDIA_SOURCES = [
  {
    name: "Utrera Digital",
    color: "bg-rose-100 text-rose-700",
    url: "https://www.utreradigital.com/web/"
  },
  {
    name: "Utrera Web",
    color: "bg-indigo-100 text-indigo-700",
    url: "https://www.utreraweb.com/"
  },
  {
    name: "Uvitel Online",
    color: "bg-emerald-100 text-emerald-700",
    url: "https://uvitelonline.com/"
  },
  {
    name: "Utrera al Día",
    color: "bg-amber-100 text-amber-800",
    url: "https://utreraaldia.com/"
  }
];

const fechaPublicacion = new Intl.DateTimeFormat("es-ES", {
  dateStyle: "short", timeZone: "Europe/Madrid",
});
const fechaActualizacion = new Intl.DateTimeFormat("es-ES", {
  dateStyle: "short", timeStyle: "short", timeZone: "Europe/Madrid",
});

export default function Noticias({ setPaginaActual }) {
  const [pestanaActiva, setPestanaActiva] = useState("todos"); // 'todos', 'Utrera Digital', 'Utrera Web', 'Uvitel Online', 'Utrera al Día', 'tv'
  const [noticiaSeleccionada, setNoticiaSeleccionada] = useState(null);

  const [boletin, setBoletin] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let solicitud;
    async function actualizar() {
      if (solicitud) return;
      const controller = new AbortController();
      solicitud = controller;
      try {
        const response = await fetch("/api/noticias-rss", {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok) throw new Error("Titulares no disponibles");
        const datos = await response.json();
        if (!controller.signal.aborted) {
          setBoletin(datos);
          setError(false);
        }
      } catch {
        if (!controller.signal.aborted) setError(true);
      } finally {
        solicitud = null;
      }
    }

    actualizar();
    const timer = window.setInterval(actualizar, 5 * 60 * 1000);
    window.addEventListener("online", actualizar);
    window.addEventListener("focus", actualizar);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("online", actualizar);
      window.removeEventListener("focus", actualizar);
      solicitud?.abort();
    };
  }, []);

  const news = boletin?.articles || [];
  const mediosSinTitulares = MEDIA_SOURCES.filter(medio =>
    (pestanaActiva === "todos" || pestanaActiva === medio.name) &&
    (medio.name === "Utrera Web" || error || (boletin && !boletin.sources.includes(medio.name)))
  );
  const noticiasFiltradas = pestanaActiva === "todos" 
    ? news 
    : news.filter(n => n.source === pestanaActiva);

  return (
    <div className="min-h-screen bg-slate-50 pb-28 text-slate-800 font-sans">
      {/* CABECERA */}
      <div className="bg-slate-900 text-white p-5 rounded-b-3xl shadow-lg relative">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setPaginaActual('home')}
              className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <ArrowLeft size={18} />
            </button>
            <h1 className="text-lg font-black">Titulares y TV Utrera</h1>
          </div>
        </div>
      </div>

      <div className="px-4 mt-4 max-w-md mx-auto">
        {/* PESTAÑAS DE FILTRADO Y TV EN DIRECTO */}
        <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
          <button
            onClick={() => setPestanaActiva("todos")}
            className={`text-[11px] px-3 py-1.5 rounded-full font-semibold shrink-0 cursor-pointer transition-colors ${pestanaActiva === 'todos' ? 'bg-amber-600 text-white shadow-sm' : 'bg-white text-slate-600 border border-slate-200'}`}
          >
            📰 Todos
          </button>
          
          {MEDIA_SOURCES.map((m) => (
            <button
              key={m.name}
              onClick={() => setPestanaActiva(m.name)}
              className={`text-[11px] px-3 py-1.5 rounded-full font-semibold shrink-0 cursor-pointer transition-colors ${pestanaActiva === m.name ? 'bg-amber-600 text-white shadow-sm' : 'bg-white text-slate-600 border border-slate-200'}`}
            >
              {m.name}
            </button>
          ))}

          <button
            onClick={() => setPestanaActiva("tv")}
            className={`text-[11px] px-3 py-1.5 rounded-full font-bold shrink-0 cursor-pointer flex items-center gap-1 transition-colors ${pestanaActiva === 'tv' ? 'bg-rose-600 text-white shadow-md animate-pulse' : 'bg-rose-50 text-rose-700 border border-rose-200'}`}
          >
            <Tv size={12} /> TV en Directo
          </button>
        </div>

        {/* CONTENIDO SEGÚN PESTAÑA */}
        {pestanaActiva === "tv" ? (
          /* REPRODUCTOR TV EN DIRECTO (UVITEL ONLINE) */
          <div className="mt-4 bg-white rounded-3xl p-5 shadow-sm border border-slate-200 text-center space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-rose-100 text-rose-700 rounded-full text-xs font-bold">
              <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping"></span>
              Uvitel TV En Directo
            </div>
            
            <p className="text-xs text-slate-500">
              Disfruta de la señal de televisión en streaming de Utrera en tiempo real.
            </p>

            <div className="relative rounded-2xl overflow-hidden shadow-inner bg-slate-900 aspect-video flex items-center justify-center">
              <iframe 
                src="https://uvitelonline.com/en-directo/" 
                title="Uvitel TV en Directo"
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>

            <a
              href="https://uvitelonline.com/en-directo/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-rose-600 text-white rounded-xl text-xs font-bold hover:bg-rose-700 transition-colors shadow-md"
            >
              Abrir reproductor a pantalla completa <ExternalLink size={14} />
            </a>
          </div>
        ) : (
          /* LISTADO DE NOTICIAS FILTRADAS */
          <div className="mt-3 space-y-2.5">
            <p className="text-xs text-slate-600" role="status">
              {boletin?.updatedAt
                ? `Última actualización correcta: ${fechaActualizacion.format(new Date(boletin.updatedAt))} (hora peninsular)`
                : error ? "Titulares temporalmente no disponibles." : "Consultando los medios…"}
              {error && boletin && " · No se pudo actualizar."}
            </p>
            {noticiasFiltradas.map((n) => {
              const fuenteInfo = MEDIA_SOURCES.find(m => m.name === n.source);
              return (
                <button
                  key={n.id}
                  onClick={() => setNoticiaSeleccionada(n)}
                  className="w-full text-left rounded-2xl border border-slate-200 bg-white p-4 shadow-sm flex gap-3 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                    <Newspaper size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${fuenteInfo?.color || "bg-slate-100 text-slate-700"}`}>
                        {n.source}
                      </span>
                      <span className="text-[10px] text-slate-400">{n.category}</span>
                    </div>
                    <h3 className="font-bold text-[14px] leading-tight mt-1.5 text-slate-900">{n.headline}</h3>
                    <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1 font-mono">
                      <Clock size={10} /> <time dateTime={n.published_at}>{fechaPublicacion.format(new Date(n.published_at))}</time>
                    </p>
                  </div>
                </button>
              );
            })}
            {mediosSinTitulares.map(medio => (
              <a
                key={medio.name}
                href={medio.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm font-bold shadow-sm hover:bg-slate-50"
              >
                Consultar {medio.name} <ExternalLink size={14} />
              </a>
            ))}
          </div>
        )}
      </div>

      {/* MODAL / DIÁLOGO DE DETALLE CON ENLACE AL MEDIO ORIGINAL */}
      {noticiaSeleccionada && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in duration-200 space-y-4">
            <div>
              <span className={`inline-block text-[10px] font-bold px-2.5 py-1 rounded-full mb-2 ${MEDIA_SOURCES.find(m => m.name === noticiaSeleccionada.source)?.color || "bg-slate-100 text-slate-700"}`}>
                {noticiaSeleccionada.source}
              </span>
              <h2 className="text-lg font-black text-slate-900 leading-tight">
                {noticiaSeleccionada.headline}
              </h2>
            </div>
            
            <p className="text-sm text-slate-600 leading-relaxed">
              <time dateTime={noticiaSeleccionada.published_at}>{fechaPublicacion.format(new Date(noticiaSeleccionada.published_at))}</time>
            </p>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
              <button
                onClick={() => setNoticiaSeleccionada(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs hover:bg-slate-200 transition-colors cursor-pointer"
              >
                Cerrar
              </button>

              <a
                href={noticiaSeleccionada.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-600 text-white font-bold text-xs hover:bg-amber-700 transition-colors shadow-md"
              >
                Leer en {noticiaSeleccionada.source} <ExternalLink size={14} />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}