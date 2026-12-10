import { createContext, useContext, type ReactNode } from 'react';

import { cores, modulos, type Modulo } from './tokens';

type Cor = { cor: string; fundo: string };

/** Fora de um módulo (cadastro, Configurações), vale a cor principal do app. */
const PADRAO: Cor = { cor: cores.primaria, fundo: cores.superficieSuave };

const Contexto = createContext<Cor>(PADRAO);

/**
 * RN-67: tudo dentro de um módulo usa a cor dele. Botões, campos, escolhas, calendário,
 * selos e abas leem esta cor quando a tela não passa outra.
 */
export function CorDoModulo({ modulo, children }: { modulo: Modulo; children: ReactNode }) {
  return <Contexto.Provider value={modulos[modulo]}>{children}</Contexto.Provider>;
}

export const useCorDoModulo = () => useContext(Contexto);
