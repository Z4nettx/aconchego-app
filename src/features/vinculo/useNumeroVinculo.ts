import { useCallback, useEffect, useState } from 'react';

import { mensagemDeErro } from '@/lib/erros';
import { lerRascunho, salvarRascunho } from '@/lib/persistencia';
import { supabase } from '@/lib/supabase';

const NOME = 'numero-vinculo';

/** O número fixo do idoso (RN-06). Guarda uma cópia para mostrar sem internet. */
export function useNumeroVinculo(idosoId: string | null) {
  const [numero, setNumero] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    if (!idosoId) return;
    const guardado = await lerRascunho<string>(idosoId, NOME);
    if (guardado) setNumero(guardado);
    const { data, error } = await supabase.rpc('pin_vinculo');
    if (error) {
      if (!guardado) setErro(mensagemDeErro(error));
      return;
    }
    setErro(null);
    setNumero(data as string);
    await salvarRascunho(idosoId, NOME, data as string);
  }, [idosoId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void carregar();
  }, [carregar]);

  return { numero, erro, carregar };
}
