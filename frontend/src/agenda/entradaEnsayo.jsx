import App from '../App';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import DashboardAdmin from '../pages/DashboardAdmin';
import { adminPruebas } from '../lib/supabaseClient';
import '../index.css';
import EnsayoAgenda from './EnsayoAgenda';
import AgendaSupabase, { repoPublico } from './AgendaSupabase';
import AgendaPublica from './AgendaPublica';
import GuiaComercial from '../pages/GuiaComercial';

const params = new URLSearchParams(location.search);
const vista = params.get('vista');
const panel = '/?vista=admin-utrera';
const agenda = '/?vista=agenda-publica-pruebas&campana=navidad';
const consultas = new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false } } });
const portada = '/?vista=portada-navidad';
const pantalla = ['portada-navidad', 'navidad', 'teatro', 'eventos'].includes(vista)
  ? <QueryClientProvider client={consultas}>
    <p className="bg-amber-50 px-4 py-2 text-center text-sm text-amber-900">Prueba privada de Navidad · <a href={portada} className="underline">Portada</a> · <a href={panel} className="underline">Panel de administración</a></p>
    <App />
  </QueryClientProvider>
  : vista === 'admin-utrera'
  ? <QueryClientProvider client={consultas}>
    <p className="bg-amber-50 px-4 py-2 text-center text-sm text-amber-900">Versión privada · Supabase de pruebas · <a href={agenda} target="_blank" rel="noopener noreferrer" className="underline">Abrir cartelera pública de pruebas</a></p>
    <DashboardAdmin />
  </QueryClientProvider>
  : vista === 'agenda-publica-pruebas' ? <main>
    <p className="bg-amber-50 px-4 py-2 text-center text-sm text-amber-900">Cartelera privada · Lectura pública de Supabase de pruebas</p>
    <AgendaPublica repo={repoPublico} navidad={params.get('campana') === 'navidad'} volver={() => location.assign(panel)} />
  </main>
  : vista === 'ficha-comercial' ? <GuiaComercial comercioInicial={params.get('comercio')} />
  : vista === 'agenda-supabase' ? <AgendaSupabase /> : <EnsayoAgenda />;

createRoot(document.getElementById('root')).render(adminPruebas ? pantalla : <p>La revisión privada no está habilitada en esta dirección.</p>);
