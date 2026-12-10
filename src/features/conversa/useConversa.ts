import { useCallback, useEffect, useId, useState } from 'react';
import { AppState } from 'react-native';

import { mensagemDeErro } from '@/lib/erros';
import { supabase } from '@/lib/supabase';

import { COLUNAS_MENSAGEM, enviarMensagem, marcarLidas, type Mensagem } from './mensagens';

/** Últimas mensagens que a tela carrega. Conversa entre família raramente passa disso. */
const LIMITE = 200;

/** Mensagens de uma conversa, em ordem de envio, atualizadas em tempo real. */
export function useConversa(vinculoId: string | null, meuId: string | null) {
  const [mensagens, setMensagens] = useState<Mensagem[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const instancia = useId();

  const atualizar = useCallback(async () => {
    if (!vinculoId || !meuId) return;
    const { data, error } = await supabase
      .from('mensagens')
      .select(COLUNAS_MENSAGEM)
      .eq('vinculo_id', vinculoId)
      .order('criada_em', { ascending: false })
      .limit(LIMITE);
    if (error) return setErro(mensagemDeErro(error));
    setErro(null);
    setMensagens((data as Mensagem[]).reverse());
    // Quem está com a conversa aberta leu o que chegou.
    void marcarLidas(vinculoId, meuId);
  }, [vinculoId, meuId]);

  useEffect(() => {
    if (!vinculoId || !meuId) return;
    const canal = supabase
      .channel(`mensagens-${vinculoId}-${instancia}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'mensagens', filter: `vinculo_id=eq.${vinculoId}` },
        () => void atualizar(),
      )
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
  }, [vinculoId, meuId, instancia, atualizar]);

  const enviar = useCallback(
    async (texto: string) => {
      if (!vinculoId) return { erro: 'Conversa não encontrada.' };
      const r = await enviarMensagem(vinculoId, texto);
      if (!r.erro) await atualizar();
      return r;
    },
    [vinculoId, atualizar],
  );

  return { mensagens, erro, enviar };
}
