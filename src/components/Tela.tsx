import { ArrowLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BotaoIcone } from '@/components/BotaoIcone';
import { Texto } from '@/components/Texto';
import { cores, espaco } from '@/theme/tokens';

type Props = {
  titulo?: string;
  /** Frase curta abaixo do título, dizendo para que serve a tela. */
  subtitulo?: string;
  /** Mostra a seta de voltar à esquerda do título. */
  aoVoltar?: () => void;
  /** Ação no canto superior direito (ex.: a engrenagem de Configurações, RN-67). */
  direita?: ReactNode;
  children: ReactNode;
};

/**
 * Moldura padrão: área segura, rolagem e cabeçalho. A tela sobe com o teclado para o
 * campo em uso ficar visível (RN-76); com o Android de ponta a ponta, `padding` é o que
 * funciona nos dois sistemas.
 */
export function Tela({ titulo, subtitulo, aoVoltar, direita, children }: Props) {
  const temCabecalho = titulo || aoVoltar || direita;
  return (
    <SafeAreaView style={styles.area}>
      <KeyboardAvoidingView behavior="padding" style={styles.area}>
        <ScrollView
          contentContainerStyle={styles.conteudo}
          keyboardShouldPersistTaps="handled"
        >
          {temCabecalho ? (
            <View style={styles.cabecalho}>
              {aoVoltar ? <BotaoIcone Icone={ArrowLeft} rotulo="Voltar" onPress={aoVoltar} /> : null}
              <View style={styles.titulos}>
                {titulo ? (
                  <Texto
                    variante="titulo"
                    accessibilityRole="header"
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.6}
                  >
                    {titulo}
                  </Texto>
                ) : null}
              </View>
              {direita}
            </View>
          ) : null}
          {subtitulo ? <Texto suave>{subtitulo}</Texto> : null}
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  area: {
    flex: 1,
    backgroundColor: cores.fundo,
  },
  conteudo: {
    padding: espaco.grande,
    paddingBottom: espaco.enorme * 2,
    gap: espaco.medio,
  },
  cabecalho: { flexDirection: 'row', alignItems: 'center', gap: espaco.medio },
  titulos: { flex: 1 },
});
