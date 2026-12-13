import { router } from 'expo-router';
import { BellRing, ChevronRight, Link } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/Aviso';
import { Cartao } from '@/components/Cartao';
import { CartaoParte } from '@/components/CartaoParte';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { TituloSecao } from '@/components/TituloSecao';
import { ModalAlerta } from '@/features/conversa/ModalAlerta';
import { useNaoLidas } from '@/features/conversa/useNaoLidas';
import { useSessao } from '@/features/sessao/SessaoProvider';
import { Avatar } from '@/features/vinculo/Avatar';
import { useVinculos } from '@/features/vinculo/useVinculos';
import { ALVO_MINIMO, cores, espaco, modulos, raio, sombra } from '@/theme/tokens';

const { cor: COR } = modulos.cuidador;

// RN-75 e RN-77: conversas com cada cuidador e o alerta para todos; Vínculos num cartão abaixo.
export default function Cuidador() {
  const usuarioId = useSessao().sessao?.user.id ?? null;
  const { vinculos, erro } = useVinculos(usuarioId, 'idoso');
  const ativos = vinculos?.filter((v) => v.status === 'ativo') ?? null;
  const naoLidas = useNaoLidas(usuarioId);
  const [alertando, setAlertando] = useState(false);

  return (
    <>
      <Tela
        titulo="Cuidador"
        subtitulo="Toque no nome de quem cuida de você para conversar. Para ver o seu número de vínculo, toque no cartão grande no fim da tela."
        aoVoltar={() => router.back()}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Mandar alerta para todos os cuidadores"
          accessibilityHint="Abre uma janela para escolher a mensagem"
          onPress={() => setAlertando(true)}
          style={({ pressed }) => [styles.alerta, pressed && { opacity: 0.85 }]}
        >
          <BellRing size={28} color={cores.textoSobrePerigo} strokeWidth={2.4} />
          <Texto variante="destaque" style={styles.textoAlerta}>
            Mandar alerta para todos
          </Texto>
        </Pressable>

        <TituloSecao titulo="Com quem conversar" />
        <Aviso texto={erro} />
        {ativos === null && !erro ? <Texto suave>Carregando...</Texto> : null}
        {ativos?.length === 0 ? (
          <Cartao>
            <Texto variante="destaque">Ninguém acompanha você ainda</Texto>
            <Texto>
              Mostre o seu número para quem vai cuidar de você. Ele fica no cartão &quot;Vínculos e seu
              número&quot;, logo abaixo.
            </Texto>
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

        <TituloSecao titulo="Outras partes de Cuidador" />
        <CartaoParte
          titulo="Vínculos e seu número"
          descricao="Seu número para quem vai cuidar de você, e quem já acompanha você."
          Icone={Link}
          onPress={() => router.push('/cuidador/vinculos')}
        />
      </Tela>
      <ModalAlerta visivel={alertando} aoFechar={() => setAlertando(false)} />
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  alerta: {
    minHeight: ALVO_MINIMO,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: espaco.pequeno,
    paddingHorizontal: espaco.grande,
    paddingVertical: espaco.medio,
    borderRadius: raio,
    backgroundColor: cores.perigo,
  },
  textoAlerta: { flexShrink: 1, color: cores.textoSobrePerigo, fontWeight: '700', textAlign: 'center' },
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
});
