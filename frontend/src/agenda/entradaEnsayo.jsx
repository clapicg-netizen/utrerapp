import React from 'react';
import { createRoot } from 'react-dom/client';
import '../index.css';
import EnsayoAgenda from './EnsayoAgenda';
import AgendaSupabase from './AgendaSupabase';

const conSupabase = new URLSearchParams(location.search).get('vista') === 'agenda-supabase';
createRoot(document.getElementById('root')).render(conSupabase ? <AgendaSupabase /> : <EnsayoAgenda />);
