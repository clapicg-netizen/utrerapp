import React from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import DashboardAdmin from '../pages/DashboardAdmin';
import { adminPruebas } from '../lib/supabaseClient';
import '../index.css';
import EnsayoAgenda from './EnsayoAgenda';
import AgendaSupabase from './AgendaSupabase';

const vista = new URLSearchParams(location.search).get('vista');
const consultas = new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false } } });
const pantalla = vista === 'admin-utrera'
  ? <QueryClientProvider client={consultas}>
    <p className="bg-amber-50 px-4 py-2 text-center text-sm text-amber-900">Versión privada · Supabase de pruebas</p>
    <DashboardAdmin />
  </QueryClientProvider>
  : vista === 'agenda-supabase' ? <AgendaSupabase /> : <EnsayoAgenda />;

createRoot(document.getElementById('root')).render(adminPruebas ? pantalla : <p>La revisión privada no está habilitada en esta dirección.</p>);
