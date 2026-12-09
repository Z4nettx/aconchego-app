import { router } from 'expo-router';
import { StyleSheet } from 'react-native';

import { Aviso } from '@/components/Aviso';
import { BotaoGrande } from '@/components/BotaoGrande';
import { Cartao } from '@/components/Cartao';
import { Selo } from '@/components/Selo';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { useSessao } from '@/features/sessao/SessaoProvider';
import { formatarPin } from '@/features/vinculo/formatarPin';
import { useNumeroVinculo } from '@/features/vinculo/useNumeroVinculo';
import { useVinculos } from '@/features/vinculo/useVinculos';
import { cores } from '@/theme/tokens';

export default function Inicio() {
  const { sessao, perfil } = useSessao();
  const usuarioId = sessao?.user.id ?? null;
  const { numero, erro, carregar } = useNumeroVinculo(usuarioId);
  const { vinculos } = useVinculos(usuarioId, 'idoso');
  const ativos = vinculos?.filter((v) => v.status === 'ativo') ?? [];
  const primeiroNome = perfil?.nome.trim().split(/\s+/)[0];

  return (
    <Tela titulo={primeiroNome ? `Olá, ${primeiroNome}` : 'Olá'}>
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
      {vinculos === null ? <Texto suave>Carregando...</Texto> : null}
      {vinculos !== null && ativos.length === 0 ? (
        <Texto suave>Ninguém ainda. Mostre o seu número para quem vai cuidar de você.</Texto>
      ) : null}
      {ativos.map((vinculo) => (
        <Cartao key={vinculo.id}>
          <Texto variante="destaque">{vinculo.nome}</Texto>
          <Selo texto="Vê os seus remédios" tom="sucesso" />
        </Cartao>
      ))}

      <BotaoGrande
        label="Configurações"
        variante="secundario"
        onPress={() => router.push('/configuracoes')}
      />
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
