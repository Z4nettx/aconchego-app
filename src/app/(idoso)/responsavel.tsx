import { router } from 'expo-router';
import { StyleSheet } from 'react-native';

import { Aviso } from '@/components/Aviso';
import { BotaoGrande } from '@/components/BotaoGrande';
import { Cartao } from '@/components/Cartao';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { useSessao } from '@/features/sessao/SessaoProvider';
import { formatarPin } from '@/features/vinculo/formatarPin';
import { ListaParaEncerrar } from '@/features/vinculo/ListaParaEncerrar';
import { useNumeroVinculo } from '@/features/vinculo/useNumeroVinculo';
import { useVinculos } from '@/features/vinculo/useVinculos';
import { cores } from '@/theme/tokens';

// RN-75: número para o cuidador, quem acompanha e encerrar o acompanhamento.
export default function Responsavel() {
  const { sessao } = useSessao();
  const usuarioId = sessao?.user.id ?? null;
  const { numero, erro, carregar } = useNumeroVinculo(usuarioId);
  const { vinculos, erro: erroVinculos, encerrar } = useVinculos(usuarioId, 'idoso');

  return (
    <Tela titulo="Responsável" subtitulo="Quem cuida de você vê só os seus remédios e consultas. As suas contas ficam só com você.">
      {/* RN-05 e RN-06: número fixo, o mesmo para todos os cuidadores. */}
      <Cartao destaque>
        <Texto variante="destaque">Seu número para o cuidador</Texto>
        {numero ? (
          <Texto
            style={styles.numero}
            accessibilityLabel={`Seu número é ${numero.split('').join(' ')}`}
          >
            {formatarPin(numero)}
          </Texto>
        ) : null}
        <Aviso texto={erro} />
        {erro ? <BotaoGrande label="Tentar de novo" onPress={() => void carregar()} /> : null}
        <Texto>
          Quem vai cuidar de você digita este número no aplicativo dele. Antes de valer, você
          confirma aqui no seu celular.
        </Texto>
      </Cartao>

      <Texto variante="destaque" accessibilityRole="header">
        Quem acompanha você
      </Texto>
      <ListaParaEncerrar
        // Pedido ainda sem resposta é respondido na pergunta que aparece na tela.
        vinculos={vinculos?.filter((v) => v.status === 'ativo') ?? null}
        erro={erroVinculos}
        vazio="Ninguém ainda. Mostre o seu número para quem vai cuidar de você."
        aoEncerrar={encerrar}
      />
      <BotaoGrande label="Voltar" variante="secundario" onPress={() => router.back()} />
    </Tela>
  );
}

const styles = StyleSheet.create({
  numero: {
    fontSize: 52,
    lineHeight: 68,
    fontWeight: '700',
    letterSpacing: 4,
    textAlign: 'center',
    color: cores.primaria,
  },
});
