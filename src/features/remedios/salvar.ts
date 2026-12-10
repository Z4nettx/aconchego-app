import { mensagemDeErro } from '@/lib/erros';
import { supabase } from '@/lib/supabase';

import type { Consulta, Medicamento } from './agenda';
import type { ValoresConsulta } from './FormConsulta';
import type { ValoresRemedio } from './FormRemedio';

type Resultado = { erro: string | null };
const resultado = (error: unknown): Resultado => ({ erro: error ? mensagemDeErro(error) : null });

// `atualizado_por` e `atualizado_em` são carimbados pelo banco: o app não manda.

export async function criarRemedio(idosoId: string, inicio: string, v: ValoresRemedio) {
  const { error } = await supabase.from('medicamentos').insert({ idoso_id: idosoId, inicio, ...v });
  return resultado(error);
}

export async function alterarRemedio(id: string, v: ValoresRemedio) {
  const { error } = await supabase.from('medicamentos').update(v).eq('id', id);
  return resultado(error);
}

/** RN-14: remédio não se apaga, se para. Também serve para voltar a tomar. */
export async function mudarAtivo(id: string, ativo: boolean) {
  const { error } = await supabase.from('medicamentos').update({ ativo }).eq('id', id);
  return resultado(error);
}

export async function buscarRemedio(id: string) {
  const { data, error } = await supabase
    .from('medicamentos')
    .select('id, idoso_id, nome, tipo, quantidade, massa_mg, dosagem, instrucoes, horarios, dias_semana, inicio, fim, ativo')
    .eq('id', id)
    .maybeSingle();
  return { remedio: data as Medicamento | null, ...resultado(error) };
}

export async function criarConsulta(idosoId: string, v: ValoresConsulta) {
  const { error } = await supabase.from('consultas').insert({ idoso_id: idosoId, ...v });
  return resultado(error);
}

export async function alterarConsulta(id: string, v: ValoresConsulta) {
  const { error } = await supabase.from('consultas').update(v).eq('id', id);
  return resultado(error);
}

export async function excluirConsulta(id: string) {
  const { error } = await supabase.from('consultas').delete().eq('id', id);
  return resultado(error);
}

export async function buscarConsulta(id: string) {
  const { data, error } = await supabase
    .from('consultas')
    .select('id, idoso_id, data, hora, com_quem, local')
    .eq('id', id)
    .maybeSingle();
  return { consulta: data as Consulta | null, ...resultado(error) };
}

/** RN-14 revisada: excluir de vez, depois da confirmação na tela. */
export async function excluirRemedio(id: string) {
  const { error } = await supabase.from('medicamentos').delete().eq('id', id);
  return resultado(error);
}
