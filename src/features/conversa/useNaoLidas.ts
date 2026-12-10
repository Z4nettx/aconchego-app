import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useId, useState } from 'react';

import { supabase } from '@/lib/supabase';

import { contarNaoLidas } from './formatar';

/** Não lidas por conversa. O RLS já limita às conversas da pessoa. */
export function useNaoLidas(meuId: string | null) {
  const [contagem, setContagem] = useState<Record<string, number>>({});
  const instancia = useId();

  const atualizar = useCallback(async () => {
    if (!meuId) return;
    const { data, error } = await supabase
      .from('mensagens')
      .select('vinculo_id, autor_id, lida_em')
      .neq('autor_id', meuId)
      .is('lida_em', null);
    // Sem a contagem, a lista de conversas continua funcionando, só sem o número.
    if (!error && data) setContagem(contarNaoLidas(data, meuId));
  }, [meuId]);

  useFocusEffect(
    useCallback(() => {
      void atualizar();
    }, [atualizar]),
  );

  useEffect(() => {
    if (!meuId) return;
    const canal = supabase
      .channel(`nao-lidas-${meuId}-${instancia}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'mensagens' }, () => void atualizar())
      .subscribe();
    return () => {
      void supabase.removeChannel(canal);
    };
  }, [meuId, instancia, atualizar]);

  return contagem;
}
