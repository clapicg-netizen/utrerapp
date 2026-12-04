import { adminPruebas, supabase } from '../lib/supabaseClient';
import { crearRepositorioAgenda } from './crearRepositorio';

export const navidadDisponible = adminPruebas || /^(?:www\.)?utrerapp\.com$/.test(window.location.hostname);
export const repositorioAgenda = crearRepositorioAgenda(supabase);
