import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

// O Expo só troca `process.env.EXPO_PUBLIC_*` quando o nome aparece escrito por inteiro.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const chave = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!url || !chave) {
  throw new Error(
    'Faltam EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Copie .env.example para .env e preencha.',
  );
}

export const supabase = createClient(url, chave, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    // No app não existe URL de retorno de login: o cadastro confirma por código.
    detectSessionInUrl: false,
  },
});

// Renovar o token só com o app em primeiro plano evita tentativas inúteis em segundo plano.
// Registrado uma única vez, na primeira importação do módulo.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (estado) => {
    if (estado === 'active') {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}
