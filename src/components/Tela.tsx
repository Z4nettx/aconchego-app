import { useEffect, useRef, type ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BotaoVoltar } from '@/components/BotaoVoltar';
import { Texto } from '@/components/Texto';
import { cores, espaco } from '@/theme/tokens';

type Props = {
  titulo?: string;
  /** Frase curta abaixo do título, dizendo para que serve a tela. */
  subtitulo?: string;
  /** Mostra o botão "Voltar", numa linha própria acima do título. */
  aoVoltar?: () => void;
  /** Ação no canto superior direito (ex.: a engrenagem de Configurações, RN-67). */
  direita?: ReactNode;
  children: ReactNode;
  /** Quando muda (ex.: a pergunta do passo a passo), a tela volta ao topo. */
  chaveRolagem?: string | number;
};

/**
 * Moldura padrão: área segura, rolagem e cabeçalho. A tela sobe com o teclado para o
 * campo em uso ficar visível (RN-76); com o Android de ponta a ponta, `padding` é o que
 * funciona nos dois sistemas.
 */
export function Tela({ titulo, subtitulo, aoVoltar, direita, children, chaveRolagem }: Props) {
  const rolagem = useRef<ScrollViewInstance>(null);
  useEffect(() => {
    rolagem.current?.scrollTo({ y: 0, animated: false });
  }, [chaveRolagem]);

  return (
    <SafeAreaView style={styles.area}>
      <KeyboardAvoidingView behavior="padding" style={styles.area}>
        <ScrollView
          ref={rolagem}
          contentContainerStyle={styles.conteudo}
          keyboardShouldPersistTaps="handled"
        >
          {aoVoltar ? <BotaoVoltar onPress={aoVoltar} /> : null}
          {titulo || direita ? (
            <View style={styles.cabecalho}>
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
