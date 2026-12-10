import { ArrowLeft, type LucideIcon } from 'lucide-react-native';
import { useRef, useState, type ReactNode, type RefObject } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BotaoIcone } from '@/components/BotaoIcone';
import { Texto } from '@/components/Texto';
import { useCorDoModulo } from '@/theme/CorDoModulo';
import { ALVO_MINIMO, cores, espaco, raio } from '@/theme/tokens';

export type Pagina = {
  titulo: string;
  Icone?: LucideIcon;
  conteudo: ReactNode;
  /** Para a página rolar sozinha até um ponto (ex.: calendário de pagamentos). */
  rolagem?: RefObject<ScrollViewInstance | null>;
};

type Props = {
  titulo: string;
  /** Cor da pílula; sem ela, a do módulo. */
  cor?: string;
  paginas: Pagina[];
  aoVoltar: () => void;
  /** Ação no canto superior direito (ex.: Alerta para todos). */
  direita?: ReactNode;
};

const MARGEM = espaco.grande;
const FOLGA = 4;

/**
 * Tela de módulo com partes internas (RN-68), no modelo do ZanettiHub: os nomes das
 * partes são títulos num trilho, e uma pílula na cor do módulo marca a atual e desliza
 * junto com o dedo (acompanha a rolagem horizontal pelo driver nativo).
 */
export function TelaComAbas({ titulo, cor: corPropria, paginas, aoVoltar, direita }: Props) {
  const doModulo = useCorDoModulo().cor;
  const cor = corPropria ?? doModulo;
  const { width } = useWindowDimensions();
  const pager = useRef<ScrollViewInstance>(null);
  const [atual, setAtual] = useState(0);
  // Valor criado uma vez e passado ao driver nativo; o estado guarda a mesma instância.
  const [deslocamento] = useState(() => new Animated.Value(0));

  const larguraDaAba = (width - MARGEM * 2 - FOLGA * 2) / paginas.length;
  const posicaoDaPilula = deslocamento.interpolate({
    inputRange: [0, width * (paginas.length - 1) || 1],
    outputRange: [0, larguraDaAba * (paginas.length - 1)],
    extrapolate: 'clamp',
  });

  const irPara = (indice: number) => {
    setAtual(indice);
    pager.current?.scrollTo({ x: indice * width, animated: true });
  };

  return (
    <SafeAreaView style={styles.area} edges={['top', 'left', 'right']}>
      <View style={styles.cabecalho}>
        <BotaoIcone Icone={ArrowLeft} rotulo="Voltar" onPress={aoVoltar} />
        <Texto
          variante="titulo"
          accessibilityRole="header"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          style={styles.titulo}
        >
          {titulo}
        </Texto>
        {direita}
      </View>

      <View style={styles.trilho} accessibilityRole="tablist">
        <Animated.View
          pointerEvents="none"
          style={[
            styles.pilula,
            { width: larguraDaAba, backgroundColor: cor, transform: [{ translateX: posicaoDaPilula }] },
          ]}
        />
        {paginas.map((pagina, indice) => {
          const ativa = indice === atual;
          const corTexto = ativa ? cores.textoSobrePrimaria : cores.textoSuave;
          return (
            <Pressable
              key={pagina.titulo}
              accessibilityRole="tab"
              accessibilityState={{ selected: ativa }}
              accessibilityLabel={`${pagina.titulo}, parte ${indice + 1} de ${paginas.length}`}
              onPress={() => irPara(indice)}
              hitSlop={4}
              style={styles.aba}
            >
              {pagina.Icone ? <pagina.Icone size={20} color={corTexto} strokeWidth={2.3} /> : null}
              <Texto
                variante="pequeno"
                style={[styles.textoAba, { color: corTexto }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
              >
                {pagina.titulo}
              </Texto>
            </Pressable>
          );
        })}
      </View>

      <KeyboardAvoidingView behavior="padding" style={styles.area}>
        <Animated.ScrollView
          ref={pager}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          scrollEventThrottle={16}
          onMomentumScrollEnd={(e) => setAtual(Math.round(e.nativeEvent.contentOffset.x / width))}
          onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: deslocamento } } }], {
            useNativeDriver: true,
          })}
        >
          {paginas.map((pagina) => (
            <ScrollView
              key={pagina.titulo}
              ref={pagina.rolagem}
              style={{ width }}
              contentContainerStyle={styles.conteudo}
              keyboardShouldPersistTaps="handled"
            >
              {pagina.conteudo}
            </ScrollView>
          ))}
        </Animated.ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  area: { flex: 1, backgroundColor: cores.fundo },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.medio,
    paddingHorizontal: MARGEM,
    paddingTop: espaco.medio,
  },
  titulo: { flex: 1 },
  trilho: {
    flexDirection: 'row',
    marginHorizontal: MARGEM,
    marginTop: espaco.medio,
    marginBottom: espaco.pequeno,
    padding: FOLGA,
    borderRadius: raio,
    backgroundColor: cores.superficieSuave,
  },
  pilula: { position: 'absolute', top: FOLGA, bottom: FOLGA, left: FOLGA, borderRadius: raio - FOLGA },
  aba: {
    flex: 1,
    minHeight: ALVO_MINIMO - 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: espaco.minimo,
  },
  textoAba: { fontWeight: '700', flexShrink: 1 },
  conteudo: { padding: MARGEM, gap: espaco.medio, paddingBottom: espaco.enorme * 2 },
});
