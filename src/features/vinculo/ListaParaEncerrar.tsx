import { useState } from 'react';

import { Aviso } from '@/components/Aviso';
import { BotaoGrande } from '@/components/BotaoGrande';
import { Cartao } from '@/components/Cartao';
import { ConfirmarAcao } from '@/components/ConfirmarAcao';
import { Selo } from '@/components/Selo';
import { Texto } from '@/components/Texto';

import type { Vinculo } from './useVinculos';

type Props = {
  vinculos: Vinculo[] | null;
  erro: string | null;
  vazio: string;
  aoEncerrar: (vinculoId: string) => Promise<void>;
};

/** RN-12: qualquer um dos dois encerra, sempre com confirmação. */
export function ListaParaEncerrar({ vinculos, erro, vazio, aoEncerrar }: Props) {
  const [alvo, setAlvo] = useState<Vinculo | null>(null);

  return (
    <>
      <Aviso texto={erro} />
      {vinculos === null && !erro ? <Texto suave>Carregando...</Texto> : null}
      {vinculos?.length === 0 ? <Texto suave>{vazio}</Texto> : null}
      {vinculos?.map((vinculo) => (
        <Cartao key={vinculo.id}>
          <Texto variante="destaque">{vinculo.nome}</Texto>
          {vinculo.status === 'pendente' ? <Selo texto="Aguardando o aceite" /> : null}
          <BotaoGrande
            label="Encerrar acompanhamento"
            variante="secundario"
            onPress={() => setAlvo(vinculo)}
          />
        </Cartao>
      ))}
      <ConfirmarAcao
        visivel={alvo !== null}
        titulo="Encerrar o acompanhamento?"
        mensagem={alvo ? `O acompanhamento com ${alvo.nome} termina agora.` : undefined}
        rotuloConfirmar="Sim, encerrar"
        perigosa
        onConfirmar={() => {
          const id = alvo?.id;
          setAlvo(null);
          if (id) void aoEncerrar(id);
        }}
        onCancelar={() => setAlvo(null)}
      />
    </>
  );
}
