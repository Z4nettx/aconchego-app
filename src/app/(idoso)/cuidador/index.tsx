import { router } from 'expo-router';
import { BellRing, ChevronRight, Link, MessageCircle, UserRoundX } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/Aviso';
import { TelaComAbas } from '@/components/Abas';
import { BotaoGrande } from '@/components/BotaoGrande';
import { Cartao } from '@/components/Cartao';
import { ConfirmarAcao } from '@/components/ConfirmarAcao';
import { Selo } from '@/components/Selo';
import { Texto } from '@/components/Texto';
import { TituloSecao } from '@/components/TituloSecao';
import { ModalAlerta } from '@/features/conversa/ModalAlerta';
import { useNaoLidas } from '@/features/conversa/useNaoLidas';
import { useSessao } from '@/features/sessao/SessaoProvider';
import { formatarPin } from '@/features/vinculo/formatarPin';
import { useNumeroVinculo } from '@/features/vinculo/useNumeroVinculo';
import { useVinculos, type Vinculo } from '@/features/vinculo/useVinculos';
import { ALVO_MINIMO, cores, espaco, modulos, raio, sombra } from '@/theme/tokens';

const { cor: COR, fundo: FUNDO } = modulos.cuidador;

const inicial = (nome: string) => nome.trim().charAt(0).toUpperCase() || '?';

// RN-75 e RN-77: Conversas (com cada cuidador e o alerta para todos) e Vínculos.
export default function Cuidador() {
  const usuarioId = useSessao().sessao?.user.id ?? null;
  const { vinculos, erro, encerrar } = useVinculos(usuarioId, 'idoso');
  const ativos = vinculos?.filter((v) => v.status === 'ativo') ?? null;
  const [alertando, setAlertando] = useState(false);

  return (
    <>
      <TelaComAbas
        titulo="Cuidador"
        aoVoltar={() => router.back()}
        direita={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Alerta para todos"
            accessibilityHint="Manda uma mensagem para todos os seus cuidadores"
            onPress={() => setAlertando(true)}
            hitSlop={4}
            style={({ pressed }) => [styles.alerta, pressed && { opacity: 0.85 }]}
          >
            <BellRing size={22} color={cores.textoSobrePerigo} strokeWidth={2.4} />
            <Texto variante="pequeno" numberOfLines={2} style={styles.textoAlerta}>
              Alerta para todos
            </Texto>
          </Pressable>
        }
        paginas={[
          {
            titulo: 'Conversas',
            Icone: MessageCircle,
            conteudo: <Conversas usuarioId={usuarioId} ativos={ativos} erro={erro} />,
          },
          {
            titulo: 'Vínculos',
            Icone: Link,
            conteudo: <Vinculos usuarioId={usuarioId} ativos={ativos} erro={erro} aoEncerrar={encerrar} />,
          },
        ]}
      />
      <ModalAlerta visivel={alertando} aoFechar={() => setAlertando(false)} />
    </>
  );
}

function Avatar({ nome }: { nome: string }) {
  return (
    <View style={styles.avatar} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Texto variante="titulo" style={{ color: COR }}>
        {inicial(nome)}
      </Texto>
    </View>
  );
}

type PropsLista = { usuarioId: string | null; ativos: Vinculo[] | null; erro: string | null };

function Conversas({ usuarioId, ativos, erro }: PropsLista) {
  const naoLidas = useNaoLidas(usuarioId);

  return (
    <>
      <TituloSecao titulo="Com quem conversar" />
      <Aviso texto={erro} />
      {ativos === null && !erro ? <Texto suave>Carregando...</Texto> : null}
      {ativos?.length === 0 ? (
        <Cartao>
          <Texto variante="destaque">Ninguém acompanha você ainda</Texto>
          <Texto>Mostre o seu número para quem vai cuidar de você. Ele fica na parte Vínculos.</Texto>
        </Cartao>
      ) : null}
      {ativos?.map((v) => {
        const novas = naoLidas[v.id] ?? 0;
        return (
          <Pressable
            key={v.id}
            accessibilityRole="button"
            accessibilityLabel={`Conversar com ${v.nome}${novas ? `, ${novas} ${novas === 1 ? 'mensagem nova' : 'mensagens novas'}` : ''}`}
            onPress={() =>
              router.push({ pathname: '/cuidador/conversa/[id]', params: { id: v.id, nome: v.nome } })
            }
            style={({ pressed }) => [styles.conversa, pressed && { opacity: 0.85 }]}
          >
            <Avatar nome={v.nome} />
            <View style={styles.flex}>
              <Texto variante="destaque" numberOfLines={1}>
                {v.nome}
              </Texto>
              <Texto variante="pequeno" suave>
                {novas ? (novas === 1 ? '1 mensagem nova' : `${novas} mensagens novas`) : 'Toque para conversar'}
              </Texto>
            </View>
            {novas ? (
              <View style={styles.contador}>
                <Texto variante="pequeno" style={styles.textoContador}>
                  {novas > 99 ? '99+' : novas}
                </Texto>
              </View>
            ) : null}
            <ChevronRight size={26} color={COR} />
          </Pressable>
        );
      })}
      <Texto variante="pequeno" suave>
        Para avisar todos de uma vez, use o botão &quot;Alerta para todos&quot; lá em cima.
      </Texto>
    </>
  );
}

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
  flex: { flex: 1, gap: 2 },
  alerta: {
    minHeight: ALVO_MINIMO,
    maxWidth: 124,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: espaco.pequeno + 2,
    paddingVertical: espaco.minimo,
    borderRadius: raio,
    backgroundColor: cores.perigo,
  },
  textoAlerta: { flexShrink: 1, color: cores.textoSobrePerigo, fontWeight: '700', lineHeight: 18 },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: FUNDO,
  },
  conversa: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.medio,
    padding: espaco.medio,
    borderRadius: raio,
    borderWidth: 1,
    borderColor: cores.bordaLeve,
    backgroundColor: cores.superficie,
    ...sombra,
  },
  contador: {
    minWidth: 30,
    height: 30,
    borderRadius: 15,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COR,
  },
  textoContador: { color: cores.textoSobrePrimaria, fontWeight: '700' },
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
