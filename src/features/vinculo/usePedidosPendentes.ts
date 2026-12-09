import { useCallback, useState } from 'react';

import { mensagemDeErro } from '@/lib/erros';
import { supabase } from '@/lib/supabase';

import { useVinculos } from './useVinculos';

export type Pedido = { id: string; nome: string };

/** Pedidos de acompanhamento esperando resposta, do mais antigo para o mais novo. */
export function usePedidosPendentes(idosoId: string | null) {
  const { vinculos, atualizar } = useVinculos(idosoId, 'idoso');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const responder = useCallback(
    async (vinculoId: string, aceitar: boolean) => {
      setEnviando(true);
      setErro(null);
      const { error } = await supabase.rpc('responder_vinculo', {
        p_vinculo_id: vinculoId,
        p_aceitar: aceitar,
      });
      // Já respondido ou encerrado do outro lado: só atualiza a lista.
      const sumiu = error && /VINCULO_NAO_(PENDENTE|ENCONTRADO)/.test(error.message);
      if (error && !sumiu) setErro(mensagemDeErro(error));
      else {
        await atualizar();
      }
      setEnviando(false);
    },
    [atualizar],
  );

  const pedidos: Pedido[] = (vinculos ?? []).filter((v) => v.status === 'pendente');
  return { pedidos, responder, erro, enviando };
}
