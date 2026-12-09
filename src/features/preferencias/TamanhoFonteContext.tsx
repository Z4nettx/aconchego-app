import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import {
  CHAVE_TAMANHO_FONTE,
  MULTIPLICADOR_POR_NIVEL,
  ehNivelFonte,
  type NivelFonte,
} from './tamanhoFonte';

type Valor = {
  nivel: NivelFonte;
  multiplicador: number;
  definirNivel: (nivel: NivelFonte) => void;
};

const Contexto = createContext<Valor | null>(null);

export function TamanhoFonteProvider({ children }: { children: ReactNode }) {
  const [nivel, setNivel] = useState<NivelFonte>('normal');

  useEffect(() => {
    let ativo = true;
    AsyncStorage.getItem(CHAVE_TAMANHO_FONTE)
      .then((salvo) => {
        // Valor salvo inválido ou de versão antiga do app cai em "normal".
        if (ativo && ehNivelFonte(salvo)) setNivel(salvo);
      })
      .catch(() => {
        // Sem leitura do armazenamento o app segue com o tamanho normal.
      });
    return () => {
      ativo = false;
    };
  }, []);

  const definirNivel = useCallback((novo: NivelFonte) => {
    setNivel(novo);
    AsyncStorage.setItem(CHAVE_TAMANHO_FONTE, novo).catch(() => {
      // A escolha vale nesta sessão mesmo que não consiga ser salva.
    });
  }, []);

  const valor = useMemo(
    () => ({ nivel, multiplicador: MULTIPLICADOR_POR_NIVEL[nivel], definirNivel }),
    [nivel, definirNivel],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useTamanhoFonte(): Valor {
  const valor = useContext(Contexto);
  if (!valor) throw new Error('useTamanhoFonte precisa estar dentro de TamanhoFonteProvider');
  return valor;
}
