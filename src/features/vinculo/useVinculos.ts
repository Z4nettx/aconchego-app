import { useCallback, useEffect, useId, useState } from 'react';
import { AppState } from 'react-native';

import type { Papel } from '@/features/sessao/destino';
import { mensagemDeErro } from '@/lib/erros';
import { supabase } from '@/lib/supabase';

import { esquecerPendente } from './recusados';

export type Vinculo = { id: string; nome: string; status: 'pendente' | 'ativo' };

const COLUNA = { idoso: 'idoso_id', responsavel: 'responsavel_id' } as const;

async function buscar(usuarioId: string, papel: Papel): Promise<Vinculo[]> {
  const outro = papel === 'idoso' ? COLUNA.responsavel : COLUNA.idoso;
  const { data, error } = await supabase
    .from('vinculos')
    .select('id, status, idoso_id, responsavel_id')
    .eq(COLUNA[papel], usuarioId)
    .neq('status', 'encerrado')
    .order('criado_em');
  if (error) throw error;
  if (!data.length) return [];

  const nomes = await supabase
    .from('profiles')
    .select('id, nome')
    .in(
      'id',
      data.map((v) => v[outro]),
    );
  if (nomes.error) throw nomes.error;

  return data.map((v) => ({
    id: v.id as string,
    status: v.status as Vinculo['status'],
    nome: (nomes.data.find((p) => p.id === v[outro])?.nome as string) ?? 'Alguém',
  }));
}

/** Acompanhamentos não encerrados da pessoa, atualizados em tempo real. */
export function useVinculos(usuarioId: string | null, papel: Papel) {
  const [vinculos, setVinculos] = useState<Vinculo[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  // Cada tela abre o seu canal: dois com o mesmo nome se atrapalham.
  const instancia = useId();

  const atualizar = useCallback(async () => {
    if (!usuarioId) return;
    try {
      setVinculos(await buscar(usuarioId, papel));
      setErro(null);
    } catch (falha) {
      // Mantém a última lista; tenta de novo ao voltar ao app ou no próximo evento.
      setErro(mensagemDeErro(falha));
    }
  }, [usuarioId, papel]);

  useEffect(() => {
    if (!usuarioId) return;
    const canal = supabase
      .channel(`vinculos-${usuarioId}-${instancia}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'vinculos',
          filter: `${COLUNA[papel]}=eq.${usuarioId}`,
        },
        () => void atualizar(),
      )
      // O Realtime não entrega o que passou: busca ao conectar.
      .subscribe((situacao) => {
        if (situacao === 'SUBSCRIBED') void atualizar();
      });
    const app = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') void atualizar();
    });
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void atualizar();

    return () => {
      app.remove();
      void supabase.removeChannel(canal);
    };
  }, [usuarioId, papel, instancia, atualizar]);

  const encerrar = useCallback(
    async (vinculoId: string) => {
      // Quem encerra não precisa do aviso de "não aceitou".
      if (usuarioId) await esquecerPendente(usuarioId, vinculoId);
      const { error } = await supabase.rpc('encerrar_vinculo', { p_vinculo_id: vinculoId });
      if (error && !error.message.includes('VINCULO_NAO_ENCONTRADO')) {
        return setErro(mensagemDeErro(error));
      }
      await atualizar();
    },
    [usuarioId, atualizar],
  );

  return { vinculos, erro, atualizar, encerrar };
}
