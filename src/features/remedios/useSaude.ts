import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { VERSAO_TERMOS } from '@/content/legal/versao';
import { mensagemDeErro } from '@/lib/erros';
import { supabase } from '@/lib/supabase';

import type { Consulta, Medicamento } from './agenda';

type Dados = { medicamentos: Medicamento[]; consultas: Consulta[]; consentido: boolean };

async function buscar(idosoId: string): Promise<Dados> {
  const [remedios, consultas, consentimento] = await Promise.all([
    supabase
      .from('medicamentos')
      .select('id, idoso_id, nome, tipo, quantidade, massa_mg, dosagem, instrucoes, horarios, dias_semana, inicio, fim, ativo')
      .eq('idoso_id', idosoId)
      .order('nome'),
    supabase
      .from('consultas')
      .select('id, idoso_id, data, hora, com_quem, local')
      .eq('idoso_id', idosoId)
      .order('data'),
    supabase
      .from('consentimentos')
      .select('aceito')
      .eq('usuario_id', idosoId)
      .eq('tipo', 'dados_saude')
      .order('registrado_em', { ascending: false })
      .limit(1),
  ]);
  const erro = remedios.error ?? consultas.error ?? consentimento.error;
  if (erro) throw erro;
  return {
    medicamentos: remedios.data as Medicamento[],
    consultas: consultas.data as Consulta[],
    consentido: consentimento.data?.[0]?.aceito === true,
  };
}

/** Remédios, consultas e consentimento de saúde do idoso, relidos ao voltar à tela. */
export function useSaude(idosoId: string | null) {
  const [dados, setDados] = useState<Dados | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const recarregar = useCallback(async () => {
    if (!idosoId) return;
    try {
      setDados(await buscar(idosoId));
      setErro(null);
    } catch (falha) {
      setErro(mensagemDeErro(falha));
    }
  }, [idosoId]);

  useFocusEffect(
    useCallback(() => {
      void recarregar();
    }, [recarregar]),
  );

  /** RN-55: o idoso que recusou no cadastro pode ativar depois. */
  const ativarSaude = useCallback(async () => {
    const { error } = await supabase.rpc('registrar_consentimento', {
      p_tipo: 'dados_saude',
      p_versao: VERSAO_TERMOS,
      p_aceito: true,
    });
    if (error) return setErro(mensagemDeErro(error));
    await recarregar();
  }, [recarregar]);

  return { dados, erro, recarregar, ativarSaude };
}
