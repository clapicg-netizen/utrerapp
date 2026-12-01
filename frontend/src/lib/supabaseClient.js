import { createClient } from '@supabase/supabase-js';

const fragment = new URLSearchParams(window.location.hash.slice(1));
export const retornoRecuperacion = fragment.get('type') === 'recovery';

export const motorPreview = process.env.REACT_APP_MOTOR_PREVIEW === 'true'
  && !/^(?:www\.)?utrerapp\.com$/.test(window.location.hostname);

const url = process.env.REACT_APP_SUPABASE_URL;
const anonKey = process.env.REACT_APP_SUPABASE_ANON_KEY;
const testUrl = 'https://bkpusgqsatyymqbisjcv.supabase.co';

if (motorPreview && url !== testUrl) {
  throw new Error('Motor requiere el proyecto Supabase de pruebas.');
}

export const supabase = createClient(url, anonKey);
