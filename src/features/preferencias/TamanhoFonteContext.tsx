import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import {
  CHAVE_TAMANHO_FONTE,
  escalaDe,
  lerNivelSalvo,
  NIVEL_MAXIMO,
  NIVEL_MINIMO,
  NIVEL_PADRAO,
  type NivelFonte,
} from './tamanhoFonte';

type Valor = {
  nivel: NivelFonte;
  multiplicador: number;
  aumentar: () => void;
  diminuir: () => void;
  podeAumentar: boolean;
  podeDiminuir: boolean;
};

const Contexto = createContext<Valor | null>(null);

export function TamanhoFonteProvider({ children }: { children: ReactNode }) {
  const [nivel, setNivel] = useState<NivelFonte>(NIVEL_PADRAO);

  useEffect(() => {
    let ativo = true;
    AsyncStorage.getItem(CHAVE_TAMANHO_FONTE)
      .then((salvo) => {
        if (ativo) setNivel(lerNivelSalvo(salvo));
      })
      .catch(() => {
        // Sem leitura do armazenamento o app segue com o tamanho padrão.
      });
    return () => {
      ativo = false;
    };
  }, []);

  const definir = useCallback((novo: NivelFonte) => {
    const limitado = Math.min(NIVEL_MAXIMO, Math.max(NIVEL_MINIMO, novo));
    setNivel(limitado);
    AsyncStorage.setItem(CHAVE_TAMANHO_FONTE, String(limitado)).catch(() => {
      // A escolha vale nesta sessão mesmo que não consiga ser salva.
    });
  }, []);

  const valor = useMemo(
    () => ({
      nivel,
      multiplicador: escalaDe(nivel),
      aumentar: () => definir(nivel + 1),
      diminuir: () => definir(nivel - 1),
      podeAumentar: nivel < NIVEL_MAXIMO,
      podeDiminuir: nivel > NIVEL_MINIMO,
    }),
    [nivel, definir],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useTamanhoFonte(): Valor {
  const valor = useContext(Contexto);
  if (!valor) throw new Error('useTamanhoFonte precisa estar dentro de TamanhoFonteProvider');
  return valor;
}
