import { router } from 'expo-router';

import { BotaoGrande } from '@/components/BotaoGrande';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { BotaoSair } from '@/features/sessao/BotaoSair';
import { useSessao } from '@/features/sessao/SessaoProvider';
import { OpcaoDigital } from '@/features/trava/OpcaoDigital';
import { ListaParaEncerrar } from '@/features/vinculo/ListaParaEncerrar';
import { useVinculos } from '@/features/vinculo/useVinculos';

export default function Ajustes() {
  const usuarioId = useSessao().sessao?.user.id ?? null;
  const { vinculos, erro, encerrar } = useVinculos(usuarioId, 'responsavel');

  return (
    <Tela titulo="Configurações">
      <Texto variante="destaque" accessibilityRole="header">
        Quem você acompanha
      </Texto>
      <ListaParaEncerrar
        vinculos={vinculos}
        erro={erro}
        vazio="Você ainda não acompanha ninguém."
        aoEncerrar={encerrar}
      />
      <OpcaoDigital />
      <BotaoGrande label="Voltar" onPress={() => router.back()} />
      <BotaoSair />
    </Tela>
  );
}
