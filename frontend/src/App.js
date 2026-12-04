import React, { useState, useEffect, useCallback, useRef } from 'react';

import { motorEnabled, motorUrl } from './motor/Motor';
import Home from './pages/Home';
import MobileNavigation from './components/app/MobileNavigation';
import DesktopHome from './pages/DesktopHome';
import GuiaComercial from './pages/GuiaComercial';
import Farmacias from './pages/Farmacias';
import Salud from './pages/Salud';
import Sanidad from './pages/Sanidad';
import AdminSanidad from './pages/AdminSanidad';
import AgendaGestiones from './pages/AgendaGestiones';
import QueVer from './pages/QueVer';
import AgendaPublica from './agenda/AgendaPublica';
import { navidadDisponible } from './agenda/repositorio';
import MenuAgenda from './pages/MenuAgenda';
import Conso from './pages/Conso';
import ConsoPreviewRoute from './conso/ConsoPreviewRoute';
import { persistentMarket } from './market/config';
import AccesoAdministracion from './pages/AccesoAdministracion';
import Tablon from './pages/Tablon';
import Teatro from './pages/Teatro';
import Noticias from './pages/Noticias';
import CajaHerramientas from './pages/CajaHerramientas';
import Gasolineras from './pages/Gasolineras';

import CercaniasSevilla from './components/CercaniasSevilla';

import {
  CarFront,
  Store,
  MessageSquare,
  Home as HomeIcon,
  Train,
  Wrench,
  Fuel,
  Calendar
} from 'lucide-react';

import { supabase } from './lib/supabaseClient';

export default function App() {
  const [paginaActual, setPagina] = useState('home');
  const mainRef = useRef(null);
  const previousPage = useRef(paginaActual);
  const [busquedaGuia, setBusquedaGuia] = useState('');
  const setPaginaActual = useCallback((pagina, busqueda = '') => {
    if (pagina === 'admin') {
      window.location.assign('/admin');
      return;
    }
    setBusquedaGuia(busqueda);
    setPagina(pagina);
  }, []);
  const [comercioIdUrl, setComercioIdUrl] = useState(null);
  const [isDesktop, setIsDesktop] = useState(() => window.matchMedia('(min-width: 1024px)').matches);

  useEffect(() => {
    const viewport = window.matchMedia('(min-width: 1024px)');
    const update = event => setIsDesktop(event.matches);
    if (viewport.addEventListener) {
      viewport.addEventListener('change', update);
      return () => viewport.removeEventListener('change', update);
    }
    viewport.addListener(update);
    return () => viewport.removeListener(update);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    const idComercio = params.get('id');

    if (idComercio) {
      setComercioIdUrl(idComercio);
      setPaginaActual('panel-comercio');
      return;
    }

    const vistaParam = params.get('vista');

    if (vistaParam === 'ficha-comercial') {
      setPaginaActual('ficha-comercial');
    } else if (vistaParam === 'navidad' && navidadDisponible) {
      setPaginaActual('navidad');
    } else if (vistaParam === 'cultura' || vistaParam === 'teatro') {
      setPaginaActual('teatro');
    } else if (vistaParam === 'trenes' || vistaParam === 'cercanias') {
      setPaginaActual('cercanias');
    } else if (vistaParam === 'gasolineras') {
      setPaginaActual('gasolineras');
    }
  }, [setPaginaActual]);

  useEffect(() => {
    if (previousPage.current !== paginaActual && !isDesktop) {
      mainRef.current?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
    previousPage.current = paginaActual;
  }, [paginaActual, isDesktop]);

  const renderizarContenidoPrincipal = () => {
    if (comercioIdUrl && paginaActual === 'panel-comercio') {
      return (
        <section className="mx-auto max-w-md space-y-4 p-6">
          <h1 className="text-xl font-bold">Gestionar ficha comercial</h1>
          <p>Solicita a la administración de UtrerApp los cambios de tu ficha mientras se habilita el acceso seguro para comerciantes.</p>
          <button type="button" className="underline" onClick={() => setPaginaActual('market')}>Volver a la Guía Comercial</button>
        </section>
      );
    }

    switch (paginaActual) {
      case 'home':
        return (
          <Home
            setPaginaActual={setPaginaActual}
          />
        );

      case 'market':
      case 'hosteleria':
        return (
          <GuiaComercial
            busquedaInicial={busquedaGuia}
            setPaginaActual={setPaginaActual}
            categoriaInicial={
              paginaActual === 'hosteleria' ? 'Hostelería' : 'Todos'
            }
          />
        );

      case 'farmacias':
        return <Farmacias setPaginaActual={setPaginaActual} />;

      case 'salud':
        return <Salud setPaginaActual={setPaginaActual} />;

      case 'sanidad':
        return <Sanidad setPaginaActual={setPaginaActual} />;

      case 'admin-sanidad':
        return (
          <AccesoAdministracion>
            {() => <AdminSanidad setPaginaActual={setPaginaActual} supabase={supabase} />}
          </AccesoAdministracion>
        );

      case 'agenda-gestiones':
        return <AgendaGestiones setPaginaActual={setPaginaActual} />;

      case 'que-ver':
        return <QueVer setPaginaActual={setPaginaActual} />;

      case 'menu-agenda':
        return <MenuAgenda setPaginaActual={setPaginaActual} />;

      case 'ficha-comercial':
        return <GuiaComercial comercioInicial={new URLSearchParams(window.location.search).get('comercio')} />;

      case 'navidad':
      case 'eventos':
        return navidadDisponible ? <AgendaPublica key={paginaActual} navidad={paginaActual === 'navidad'} volver={() => setPaginaActual('menu-agenda')} />
          : <MenuAgenda setPaginaActual={setPaginaActual} />;

      case 'teatro':
        return <Teatro setPaginaActual={setPaginaActual} />;

      case 'noticias':
        return <Noticias setPaginaActual={setPaginaActual} />;

      case 'conso':
        return <Conso setPaginaActual={setPaginaActual} />;

      case 'caja-herramientas':
        return <CajaHerramientas setPaginaActual={setPaginaActual} />;

      case 'gasolineras':
        return <Gasolineras setPaginaActual={setPaginaActual} />;

      case 'tablon':
        return <Tablon setPaginaActual={setPaginaActual} />;

      case 'cercanias':
        return (
          <div className="w-full">
            <div className="max-w-3xl mx-auto px-4 pt-3">
              <button
                onClick={() => setPaginaActual('home')}
                className="text-xs bg-slate-200 hover:bg-slate-300 px-3 py-2 rounded-lg font-medium text-slate-700 transition"
              >
                ← Volver al inicio
              </button>
            </div>

            <CercaniasSevilla />
          </div>
        );

      default:
        return (
          <Home
            setPaginaActual={setPaginaActual}
          />
        );
    }
  };

  if (persistentMarket && paginaActual === 'conso') return <ConsoPreviewRoute view="conso" />;

  if (paginaActual === 'home' && isDesktop) {
    return <DesktopHome onNavigate={setPaginaActual} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 relative flex flex-col lg:flex-row">

      {/* BARRA LATERAL DE ESCRITORIO */}

      <aside className="hidden lg:flex lg:w-72 bg-white border-r border-slate-200 flex-col justify-between p-6 shrink-0 sticky top-0 h-screen shadow-sm">

        <div>

          <div
            className="flex items-center gap-3 mb-8 cursor-pointer"
            onClick={() => setPaginaActual('home')}
          >
            <div className="w-10 h-10 rounded-xl bg-amber-600 flex items-center justify-center text-white font-bold text-xl shadow-md">
              U
            </div>

            <div>
              <h1 className="font-extrabold text-slate-900 text-lg leading-tight">
                UTRERAPP
              </h1>
              <p className="text-xs text-slate-500 font-medium">
                Tu guía local digital
              </p>
            </div>
          </div>

          <nav className="space-y-1.5">

            <button
              onClick={() => setPaginaActual('home')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                paginaActual === 'home'
                  ? 'bg-amber-50 text-amber-700 font-semibold shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <HomeIcon size={18} />
              <span>Inicio / Portada</span>
            </button>

            <button
              onClick={() => setPaginaActual('market')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                paginaActual === 'market' || paginaActual === 'hosteleria'
                  ? 'bg-amber-50 text-amber-700 font-semibold shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Store size={18} />
              <span>Guía Comercial</span>
            </button>

            {motorEnabled && (
              <a href={motorUrl} className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition text-slate-600 hover:bg-slate-100">
                <CarFront size={18} aria-hidden="true" />
                <span>Motor</span>
              </a>
            )}

            <button
              onClick={() => setPaginaActual('cercanias')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                paginaActual === 'cercanias'
                  ? 'bg-blue-50 text-blue-700 font-semibold shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Train size={18} />
              <span>Trenes de Utrera</span>
            </button>

            <button
              onClick={() => setPaginaActual('caja-herramientas')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                paginaActual === 'caja-herramientas'
                  ? 'bg-amber-50 text-amber-700 font-semibold shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Wrench size={18} />
              <span>Caja de herramientas</span>
            </button>

            <button
              onClick={() => setPaginaActual('gasolineras')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                paginaActual === 'gasolineras'
                  ? 'bg-amber-50 text-amber-700 font-semibold shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Fuel size={18} />
              <span>Gasolineras</span>
            </button>

            <button
              onClick={() => setPaginaActual('teatro')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                paginaActual === 'teatro'
                  ? 'bg-amber-50 text-amber-700 font-semibold shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Calendar size={18} />
              <span>Eventos (Teatro / Fiestas)</span>
            </button>

            <button
              onClick={() => setPaginaActual('conso')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                paginaActual === 'conso'
                  ? 'bg-rose-50 text-rose-700 font-semibold shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <MessageSquare size={18} />
              <span>Conso IA</span>
            </button>

          </nav>
        </div>

        <div className="pt-4 border-t border-slate-100 text-xs text-slate-400 text-center">
          Utrerapp v2.0 • Escritorio & Móvil
        </div>

      </aside>

      {/* CONTENIDO PRINCIPAL */}

      <main id="app-content" ref={mainRef} tabIndex={-1} className="mobile-app-content flex-1 overflow-y-auto">
        {renderizarContenidoPrincipal()}
      </main>

      <MobileNavigation currentView={paginaActual} onNavigate={setPaginaActual} />
    </div>
  );
}
