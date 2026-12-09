import { router } from 'expo-router';

import { BotaoGrande } from '@/components/BotaoGrande';
import { Cartao } from '@/components/Cartao';
import { Opcoes } from '@/components/Opcoes';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { NIVEIS_FONTE, ROTULO_POR_NIVEL } from '@/features/preferencias/tamanhoFonte';
import { useTamanhoFonte } from '@/features/preferencias/TamanhoFonteContext';
import { BotaoSair } from '@/features/sessao/BotaoSair';
import { OpcaoDigital } from '@/features/trava/OpcaoDigital';

// Quem acompanha o idoso mudou para o cartão Responsável (RN-75).
export default function Configuracoes() {
  const { nivel, definirNivel } = useTamanhoFonte();

  return (
    <Tela titulo="Configurações">
      <Cartao>
        <Texto variante="destaque" accessibilityRole="header">
          Tamanho da letra
        </Texto>
        <Opcoes
          opcoes={NIVEIS_FONTE.map((n) => ({ valor: n, rotulo: ROTULO_POR_NIVEL[n] }))}
          marcadas={[nivel]}
          aoTocar={definirNivel}
        />
      </Cartao>
      <OpcaoDigital />
      <BotaoGrande label="Voltar" onPress={() => router.back()} />
      <BotaoSair />
    </Tela>
  );
}
