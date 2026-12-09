import { useRef, useState, type ReactNode, type RefObject } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BotaoGrande } from '@/components/BotaoGrande';
import { Texto } from '@/components/Texto';
import { ALVO_MINIMO, cores, espaco, raio } from '@/theme/tokens';

export type Pagina = {
  titulo: string;
  conteudo: ReactNode;
  /** Para a página rolar sozinha até um ponto (ex.: calendário de pagamentos). */
  rolagem?: RefObject<ScrollViewInstance | null>;
};

type Props = {
  titulo: string;
  paginas: Pagina[];
  aoVoltar: () => void;
};

/**
 * Tela de módulo com partes internas (RN-68). Troca de parte tocando na aba ou
 * arrastando para o lado; o arrasto é só atalho (RNF-04).
 */
export function TelaComAbas({ titulo, paginas, aoVoltar }: Props) {
  const { width } = useWindowDimensions();
  const pager = useRef<ScrollViewInstance>(null);
  const [atual, setAtual] = useState(0);

  const irPara = (indice: number) => {
    setAtual(indice);
    pager.current?.scrollTo({ x: indice * width, animated: true });
  };

  return (
    <SafeAreaView style={styles.area} edges={['top', 'left', 'right']}>
      <View style={styles.topo}>
        <View style={styles.linhaTitulo}>
          <Texto variante="titulo" style={styles.titulo}>
            {titulo}
          </Texto>
          <View>
            <BotaoGrande label="Voltar" variante="secundario" onPress={aoVoltar} />
          </View>
        </View>
        <View style={styles.abas} accessibilityRole="tablist">
          {paginas.map((pagina, indice) => {
            const ativa = indice === atual;
            return (
              <Pressable
                key={pagina.titulo}
                accessibilityRole="tab"
                accessibilityState={{ selected: ativa }}
                accessibilityLabel={`${pagina.titulo}, parte ${indice + 1} de ${paginas.length}`}
                onPress={() => irPara(indice)}
                style={[styles.aba, ativa && styles.abaAtiva]}
              >
                <Texto
                  variante="destaque"
                  style={{ color: ativa ? cores.textoSobrePrimaria : cores.primaria, textAlign: 'center' }}
                >
                  {pagina.titulo}
                </Texto>
              </Pressable>
            );
          })}
        </View>
      </View>

      <ScrollView
        ref={pager}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setAtual(Math.round(e.nativeEvent.contentOffset.x / width))}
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
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  area: { flex: 1, backgroundColor: cores.fundo },
  topo: {
    gap: espaco.medio,
    paddingHorizontal: espaco.grande,
    paddingTop: espaco.medio,
    paddingBottom: espaco.medio,
    borderBottomWidth: 2,
    borderBottomColor: cores.borda,
  },
  linhaTitulo: { flexDirection: 'row', alignItems: 'center', gap: espaco.medio },
  titulo: { flex: 1 },
  abas: { flexDirection: 'row', gap: espaco.pequeno },
  aba: {
    flex: 1,
    minHeight: ALVO_MINIMO,
    justifyContent: 'center',
    paddingHorizontal: espaco.pequeno,
    borderWidth: 2,
    borderColor: cores.primaria,
    borderRadius: raio,
    backgroundColor: cores.superficie,
  },
  abaAtiva: { backgroundColor: cores.primaria },
  conteudo: { padding: espaco.grande, gap: espaco.grande, paddingBottom: espaco.enorme * 2 },
});
