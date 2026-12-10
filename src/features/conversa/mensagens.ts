import { mensagemDeErro } from '@/lib/erros';
import { supabase } from '@/lib/supabase';

export type Mensagem = {
  id: string;
  vinculo_id: string;
  autor_id: string;
  texto: string;
  alerta: boolean;
  criada_em: string;
  lida_em: string | null;
};

export const COLUNAS_MENSAGEM = 'id, vinculo_id, autor_id, texto, alerta, criada_em, lida_em';
export const LIMITE_TEXTO = 1000;

/** RN-77: frases do "Alerta para todos", da mais urgente para a mais tranquila. */
export const FRASES_ALERTA = [
  'Preciso de ajuda agora',
  'Estou passando mal',
  'Me liga, por favor',
  'Caí, mas estou bem',
  'Estou bem, não se preocupe',
] as const;

type Resultado = { erro: string | null };
const resultado = (error: unknown): Resultado => ({ erro: error ? mensagemDeErro(error) : null });

export async function enviarMensagem(vinculoId: string, texto: string): Promise<Resultado> {
  const limpo = texto.trim();
  if (!limpo) return { erro: 'Escreva a mensagem antes de enviar.' };
  const { error } = await supabase.from('mensagens').insert({ vinculo_id: vinculoId, texto: limpo });
  return resultado(error);
}

/** Manda o alerta para todos os cuidadores ativos. Devolve para quantos foi. */
export async function alertarTodos(texto: string): Promise<{ total: number; erro: string | null }> {
  const { data, error } = await supabase.rpc('alertar_todos', { p_texto: texto });
  if (error) {
    if (error.message.includes('SEM_CUIDADORES')) {
      return { total: 0, erro: 'Ninguém acompanha você ainda. Mostre o seu número em Vínculos.' };
    }
    if (error.message.includes('ALERTA_VAZIO')) return { total: 0, erro: 'Escolha uma frase ou escreva.' };
    return { total: 0, erro: mensagemDeErro(error) };
  }
  return { total: data as number, erro: null };
}

/** Marca como lidas as mensagens que o outro mandou nesta conversa. */
export async function marcarLidas(vinculoId: string, meuId: string) {
  await supabase
    .from('mensagens')
    .update({ lida_em: new Date().toISOString() })
    .eq('vinculo_id', vinculoId)
    .neq('autor_id', meuId)
    .is('lida_em', null);
}
