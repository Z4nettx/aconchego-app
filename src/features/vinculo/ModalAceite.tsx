import { useState } from 'react';
import { Modal } from 'react-native';

import { BotaoGrande } from '@/components/BotaoGrande';
import { ConfirmarAcao } from '@/components/ConfirmarAcao';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { cores } from '@/theme/tokens';

import type { Pedido } from './usePedidosPendentes';

type Props = {
  pedido: Pedido | null;
  erro: string | null;
  enviando: boolean;
  aoResponder: (vinculoId: string, aceitar: boolean) => void;
};

/** RN-09: só o "Sim" do idoso dá acesso a quem digitou o número. */
export function ModalAceite({ pedido, erro, enviando, aoResponder }: Props) {
  const [recusando, setRecusando] = useState<string | null>(null);
  if (!pedido) return null;

  return (
    <Modal visible onRequestClose={() => {}}>
      <Tela titulo="Pedido de acompanhamento">
        <Texto variante="titulo">{pedido.nome} quer acompanhar você. Aceitar?</Texto>
        <Texto>
          Se aceitar, essa pessoa vai ver os seus remédios e se você tomou. As suas contas continuam
          só suas. Se não conhece essa pessoa, toque em Não.
        </Texto>
        {erro ? (
          <Texto accessibilityRole="alert" style={{ color: cores.perigo }}>
            {erro}
          </Texto>
        ) : null}
        <BotaoGrande label="Sim" onPress={() => aoResponder(pedido.id, true)} desabilitado={enviando} />
        <BotaoGrande
          label="Não"
          variante="secundario"
          onPress={() => setRecusando(pedido.id)}
          desabilitado={enviando}
        />
        <ConfirmarAcao
          visivel={recusando === pedido.id}
          titulo="Recusar o pedido?"
          mensagem={`${pedido.nome} não vai ver nada seu.`}
          rotuloConfirmar="Sim, recusar"
          onConfirmar={() => {
            setRecusando(null);
            aoResponder(pedido.id, false);
          }}
          onCancelar={() => setRecusando(null)}
        />
      </Tela>
    </Modal>
  );
}
