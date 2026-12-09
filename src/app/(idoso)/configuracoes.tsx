import { router } from 'expo-router';

import { BotaoGrande } from '@/components/BotaoGrande';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { BotaoSair } from '@/features/sessao/BotaoSair';
import { useSessao } from '@/features/sessao/SessaoProvider';
import { OpcaoDigital } from '@/features/trava/OpcaoDigital';
import { ListaParaEncerrar } from '@/features/vinculo/ListaParaEncerrar';
import { useVinculos } from '@/features/vinculo/useVinculos';

// RN-56: o idoso vê quem tem acesso e a que dados, e retira o acesso quando quiser.
export default function Configuracoes() {
  const usuarioId = useSessao().sessao?.user.id ?? null;
  const { vinculos, erro, encerrar } = useVinculos(usuarioId, 'idoso');

  return (
    <Tela titulo="Configurações">
      <Texto variante="destaque" accessibilityRole="header">
        Quem acompanha você
      </Texto>
      <Texto>Os seus cuidadores veem só os seus remédios. As suas contas ficam só com você.</Texto>
      <ListaParaEncerrar
        // Pedido ainda sem resposta é respondido na pergunta que aparece na tela.
        vinculos={vinculos?.filter((v) => v.status === 'ativo') ?? null}
        erro={erro}
        vazio="Ninguém acompanha você ainda."
        aoEncerrar={encerrar}
      />
      <OpcaoDigital />
      <BotaoGrande label="Voltar" onPress={() => router.back()} />
      <BotaoSair />
    </Tela>
  );
}
