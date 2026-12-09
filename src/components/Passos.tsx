import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { Aviso } from '@/components/Aviso';
import { BotaoGrande } from '@/components/BotaoGrande';
import { Texto } from '@/components/Texto';
import { espaco } from '@/theme/tokens';

export type Passo = {
  titulo: string;
  /** Frase de ajuda abaixo do título. */
  ajuda?: string;
  conteudo: ReactNode;
  /** Devolve a mensagem de erro do passo, ou `null` quando dá para continuar. */
  validar?: () => string | null;
};

type Props = {
  passos: Passo[];
  rotuloConcluir: string;
  aoConcluir: () => void;
  aoCancelar: () => void;
  enviando?: boolean;
  /** Erro do servidor ao salvar. */
  erro?: string | null;
};

/** Formulário de um campo por passo (RN-13), com a contagem "Passo 2 de 5". */
export function Passos({ passos, rotuloConcluir, aoConcluir, aoCancelar, enviando, erro }: Props) {
  const [indice, setIndice] = useState(0);
  const [erroDoPasso, setErroDoPasso] = useState<string | null>(null);
  const passo = passos[indice];
  const ultimo = indice === passos.length - 1;

  const avancar = () => {
    const problema = passo.validar?.() ?? null;
    setErroDoPasso(problema);
    if (problema) return;
    if (ultimo) aoConcluir();
    else setIndice(indice + 1);
  };

  const voltar = () => {
    setErroDoPasso(null);
    if (indice === 0) aoCancelar();
    else setIndice(indice - 1);
  };

  return (
    <View style={{ gap: espaco.grande }}>
      <Texto suave>
        Passo {indice + 1} de {passos.length}
      </Texto>
      <Texto variante="titulo" accessibilityRole="header">
        {passo.titulo}
      </Texto>
      {passo.ajuda ? <Texto>{passo.ajuda}</Texto> : null}
      {passo.conteudo}
      <Aviso texto={erroDoPasso ?? (ultimo ? (erro ?? null) : null)} />
      <BotaoGrande
        label={ultimo ? (enviando ? 'Salvando...' : rotuloConcluir) : 'Continuar'}
        desabilitado={enviando}
        onPress={avancar}
      />
      <BotaoGrande label={indice === 0 ? 'Cancelar' : 'Voltar'} variante="secundario" onPress={voltar} />
    </View>
  );
}
