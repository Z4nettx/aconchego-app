import { ehErroDeRede, mensagemDeErro } from '@/lib/erros';
import { supabase } from '@/lib/supabase';

import type { Falha } from './trava';

// O PIN de entrada mora no banco (RN-65): criado uma vez, vale em qualquer aparelho.
// O aparelho guarda só uma cópia para abrir o app sem internet.

export type Conferencia = { tipo: 'ok' } | Falha | { tipo: 'sem-internet' };

const semInternet = (erro: unknown) => ehErroDeRede(erro as { name?: unknown; message?: unknown });

/** `null` quando não deu para saber (sem internet). */
export async function temPinEntrada(): Promise<boolean | null> {
  const { data, error } = await supabase.rpc('tem_pin_entrada');
  return error ? null : Boolean(data);
}

export async function definirPinEntrada(pin: string): Promise<{ erro: string | null; codigo?: string }> {
  const { error } = await supabase.rpc('definir_pin_entrada', { p_pin: pin });
  if (!error) return { erro: null };
  return { erro: mensagemDeErro(error), codigo: error.message };
}

export async function conferirPinEntrada(pin: string): Promise<Conferencia> {
  const { data, error } = await supabase.rpc('conferir_pin_entrada', { p_pin: pin });
  if (error) {
    if (semInternet(error)) return { tipo: 'sem-internet' };
    throw error;
  }
  const linha = (data as { ok: boolean; restam: number; bloqueado_ate: string | null }[])[0];
  if (linha.ok) return { tipo: 'ok' };
  if (linha.bloqueado_ate) return { tipo: 'bloqueado', ate: Date.parse(linha.bloqueado_ate) };
  return { tipo: 'errado', restam: linha.restam };
}
