import AsyncStorage from '@react-native-async-storage/async-storage';

import { chaveDoUsuario } from '@/lib/persistencia';
import { supabase } from '@/lib/supabase';

import type { Perfil } from './destino';

const chaveDoCache = (usuarioId: string) => chaveDoUsuario(usuarioId, 'perfil');

export type ResultadoPerfil =
  /** `perfil: null` quando o servidor respondeu que a pessoa ainda não tem perfil. */
  | { tipo: 'ok'; perfil: Perfil | null; doCache: boolean }
  /** Sem internet e sem cópia salva: não dá para saber. */
  | { tipo: 'indisponivel' };

async function lerCache(usuarioId: string): Promise<Perfil | null> {
  try {
    const bruto = await AsyncStorage.getItem(chaveDoCache(usuarioId));
    return bruto ? (JSON.parse(bruto) as Perfil) : null;
  } catch {
    return null;
  }
}

/**
 * Busca o perfil no servidor e guarda uma cópia local, para o app abrir sem internet
 * com a sessão salva. Erro do servidor nunca é tratado como "sem perfil": isso mandaria
 * quem já tem conta de volta para o cadastro.
 */
export async function carregarPerfil(usuarioId: string): Promise<ResultadoPerfil> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, papel, nome')
      .eq('id', usuarioId)
      .maybeSingle();
    if (error) throw error;

    if (data) {
      await AsyncStorage.setItem(chaveDoCache(usuarioId), JSON.stringify(data));
      return { tipo: 'ok', perfil: data as Perfil, doCache: false };
    }
    await AsyncStorage.removeItem(chaveDoCache(usuarioId));
    return { tipo: 'ok', perfil: null, doCache: false };
  } catch {
    const emCache = await lerCache(usuarioId);
    return emCache ? { tipo: 'ok', perfil: emCache, doCache: true } : { tipo: 'indisponivel' };
  }
}
