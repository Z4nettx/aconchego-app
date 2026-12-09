import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { mensagemDeErro } from '@/lib/erros';
import { supabase } from '@/lib/supabase';

import { paraBanco, type Categoria, type Fatura } from './organizar';

const COLUNAS = 'id, descricao, categoria, valor, vencimento, recorrente, codigo_pagamento, pago_em';

export type ValoresFatura = {
  descricao: string;
  categoria: Categoria;
  centavos: number;
  vencimento: string;
  recorrente: boolean;
  codigo_pagamento: string | null;
};

type Resultado = { erro: string | null };
const resultado = (error: unknown): Resultado => ({ erro: error ? mensagemDeErro(error) : null });

const paraLinha = ({ centavos, vencimento, recorrente, ...resto }: ValoresFatura) => ({
  ...resto,
  valor: paraBanco(centavos),
  vencimento,
  recorrente,
  // A recorrente guarda o dia original, para a de 31 voltar a 31 depois de fevereiro (RN-22).
  dia_vencimento: recorrente ? Number(vencimento.slice(8)) : null,
});

/** Contas do idoso. Só ele as vê (RN-24): a RLS devolve zero linhas para qualquer outro. */
export function useFaturas(idosoId: string | null) {
  const [faturas, setFaturas] = useState<Fatura[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const recarregar = useCallback(async () => {
    if (!idosoId) return;
    const { data, error } = await supabase
      .from('faturas')
      .select(COLUNAS)
      .eq('idoso_id', idosoId)
      .order('vencimento');
    if (error) return setErro(mensagemDeErro(error));
    setFaturas(data as Fatura[]);
    setErro(null);
  }, [idosoId]);

  useFocusEffect(
    useCallback(() => {
      void recarregar();
    }, [recarregar]),
  );

  return { faturas, erro, recarregar };
}

export async function criarFatura(idosoId: string, v: ValoresFatura) {
  const { error } = await supabase.from('faturas').insert({ idoso_id: idosoId, ...paraLinha(v) });
  return resultado(error);
}

export async function alterarFatura(id: string, v: ValoresFatura) {
  const { error } = await supabase.from('faturas').update(paraLinha(v)).eq('id', id);
  return resultado(error);
}

export async function excluirFatura(id: string) {
  const { error } = await supabase.from('faturas').delete().eq('id', id);
  return resultado(error);
}

/** Marca como paga; a recorrente ganha a do mês seguinte no banco (RN-22). */
export async function marcarPaga(id: string) {
  const { error } = await supabase.rpc('marcar_fatura_paga', { p_fatura: id });
  return resultado(error);
}

export async function buscarFatura(id: string) {
  const { data, error } = await supabase.from('faturas').select(COLUNAS).eq('id', id).maybeSingle();
  return { fatura: data as Fatura | null, ...resultado(error) };
}
