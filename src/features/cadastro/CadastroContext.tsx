import { createContext, use, useCallback, useState, type ReactNode } from 'react';

import type { Papel } from '@/features/sessao/destino';

export type PassoCadastro = 'nome' | 'email' | 'conferir-email' | 'senha' | 'codigo' | 'termos';

export type DadosCadastro = {
  papel: Papel | '';
  nome: string;
  email: string;
  senha: string;
  passo: PassoCadastro;
  aceitouTermos: boolean;
};

export const CADASTRO_VAZIO: DadosCadastro = {
  papel: '',
  nome: '',
  email: '',
  senha: '',
  passo: 'nome',
  aceitouTermos: false,
};

type Valor = {
  dados: DadosCadastro;
  mudar: (parte: Partial<DadosCadastro>) => void;
  limpar: () => void;
};

const Contexto = createContext<Valor | null>(null);

/**
 * Um só estado para todas as telas do cadastro, só na memória (como no ZanettiHub):
 * sobrevive ao app ir para o segundo plano, não a fechar o app. Fica acima da navegação
 * porque a pilha de telas é remontada quando a sessão nasce, depois do código.
 */
export function CadastroProvider({ children }: { children: ReactNode }) {
  const [dados, setDados] = useState(CADASTRO_VAZIO);
  const mudar = useCallback(
    (parte: Partial<DadosCadastro>) => setDados((atual) => ({ ...atual, ...parte })),
    [],
  );
  const limpar = useCallback(() => setDados(CADASTRO_VAZIO), []);

  return <Contexto value={{ dados, mudar, limpar }}>{children}</Contexto>;
}

export function useCadastro(): Valor {
  const valor = use(Contexto);
  if (!valor) throw new Error('useCadastro precisa estar dentro de CadastroProvider');
  return valor;
}
