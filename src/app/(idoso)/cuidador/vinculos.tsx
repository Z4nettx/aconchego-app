import { router } from 'expo-router';
import { UserRoundX } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/Aviso';
import { BotaoGrande } from '@/components/BotaoGrande';
import { ConfirmarAcao } from '@/components/ConfirmarAcao';
import { Selo } from '@/components/Selo';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { TituloSecao } from '@/components/TituloSecao';
import { useSessao } from '@/features/sessao/SessaoProvider';
import { Avatar } from '@/features/vinculo/Avatar';
import { formatarPin } from '@/features/vinculo/formatarPin';
import { useNumeroVinculo } from '@/features/vinculo/useNumeroVinculo';
import { useVinculos, type Vinculo } from '@/features/vinculo/useVinculos';
import { ALVO_MINIMO, cores, espaco, modulos, raio, sombra } from '@/theme/tokens';

const { cor: COR, fundo: FUNDO } = modulos.cuidador;

// RN-05, RN-06 e RN-75: número fixo de vínculo e a grade com quem acompanha o idoso.
export default function TelaVinculos() {
  const usuarioId = useSessao().sessao?.user.id ?? null;
  const { vinculos, erro, encerrar } = useVinculos(usuarioId, 'idoso');
  const ativos = vinculos?.filter((v) => v.status === 'ativo') ?? null;

  return (
    <Tela
      titulo="Vínculos e seu número"
      subtitulo="Mostre o seu número para quem vai cuidar de você. Para voltar, toque em Voltar, lá em cima."
      aoVoltar={() => router.back()}
    >
      <Vinculos usuarioId={usuarioId} ativos={ativos} erro={erro} aoEncerrar={encerrar} />
    </Tela>
  );
}

type PropsLista = { usuarioId: string | null; ativos: Vinculo[] | null; erro: string | null };

function Vinculos({
  usuarioId,
  ativos,
  erro,
  aoEncerrar,
}: PropsLista & { aoEncerrar: (vinculoId: string) => Promise<void> }) {
  const { numero, erro: erroNumero, carregar } = useNumeroVinculo(usuarioId);
  const [alvo, setAlvo] = useState<Vinculo | null>(null);

  return (
    <>
      <TituloSecao titulo="Seu número de vínculo" />
      {/* RN-05 e RN-06: número fixo, o mesmo para todos os cuidadores. */}
      {numero ? (
        <View
          style={styles.numero}
          accessible
          accessibilityLabel={`Seu número de vínculo é ${numero.split('').join(' ')}`}
        >
          <Texto style={styles.textoNumero} numberOfLines={1} adjustsFontSizeToFit>
            {formatarPin(numero)}
          </Texto>
        </View>
      ) : null}
      <Aviso texto={erroNumero} />
      {erroNumero ? <BotaoGrande label="Tentar de novo" onPress={() => void carregar()} /> : null}
      <Texto suave>
        Quem vai cuidar de você digita este número no aplicativo dele. Antes de valer, você confirma
        aqui no seu celular.
      </Texto>

      <TituloSecao titulo="Quem cuida de você" />
      <Aviso texto={erro} />
      {ativos?.length === 0 ? <Texto suave>Ninguém ainda.</Texto> : null}
      <View style={styles.grade}>
        {ativos?.map((v) => (
          <View key={v.id} style={styles.celula}>
            <View accessible accessibilityLabel={`${v.nome}, acompanha você`} style={styles.centro}>
              <Avatar nome={v.nome} />
              <Texto variante="destaque" numberOfLines={2} style={styles.textoCentro}>
                {v.nome}
              </Texto>
              <Selo texto="Acompanha você" />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Encerrar o acompanhamento de ${v.nome}`}
              onPress={() => setAlvo(v)}
              style={({ pressed }) => [styles.encerrar, pressed && { opacity: 0.8 }]}
            >
              <UserRoundX size={20} color={cores.perigo} />
              <Texto variante="pequeno" style={{ color: cores.perigo, fontWeight: '700' }}>
                Encerrar
              </Texto>
            </Pressable>
          </View>
        ))}
      </View>
      <ConfirmarAcao
        visivel={alvo !== null}
        titulo="Encerrar o acompanhamento?"
        mensagem={alvo ? `${alvo.nome} deixa de ver seus remédios e de conversar com você agora.` : undefined}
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

const styles = StyleSheet.create({
  numero: {
    alignSelf: 'stretch',
    alignItems: 'center',
    paddingVertical: espaco.medio,
    paddingHorizontal: espaco.grande,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: COR,
    backgroundColor: FUNDO,
  },
  textoNumero: { fontSize: 44, lineHeight: 58, fontWeight: '800', letterSpacing: 4, color: COR },
  grade: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.medio },
  celula: {
    width: '47.5%',
    flexGrow: 1,
    gap: espaco.pequeno,
    padding: espaco.medio,
    borderRadius: raio,
    borderWidth: 1,
    borderColor: cores.bordaLeve,
    backgroundColor: cores.superficie,
    ...sombra,
  },
  centro: { alignItems: 'center', gap: espaco.pequeno },
  textoCentro: { textAlign: 'center' },
  encerrar: {
    minHeight: ALVO_MINIMO - 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: raio,
    borderWidth: 1.5,
    borderColor: cores.perigo,
    marginTop: 'auto',
  },
});
