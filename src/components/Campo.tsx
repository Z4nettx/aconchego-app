import { useState, type Ref } from 'react';
import { StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

import { Texto } from '@/components/Texto';
import { multiplicadorMaximoDoSistema } from '@/features/preferencias/tamanhoFonte';
import { useTamanhoFonte } from '@/features/preferencias/TamanhoFonteContext';
import { useCorDoModulo } from '@/theme/CorDoModulo';
import { ALVO_MINIMO, cores, espaco, FAMILIA, fonte, raio } from '@/theme/tokens';

type Props = Omit<TextInputProps, 'style' | 'ref' | 'placeholder'> & {
  /** Obrigatório: todo campo tem o nome escrito na tela, e não só um texto fantasma. */
  rotulo: string;
  /**
   * Obrigatório: o que fazer no campo, começando por um verbo ("Escreva o nome do
   * remédio aqui"). Complementa o rótulo, nunca o substitui.
   */
  placeholder: string;
  /** Frase de ajuda abaixo do nome. */
  ajuda?: string;
  erro?: string | null;
  /** Para o "Próximo" do teclado focar este campo (RN-76). */
  ref?: Ref<TextInputInstance>;
};

export function Campo({ rotulo, ajuda, erro, ref, ...resto }: Props) {
  const { multiplicador, nivel } = useTamanhoFonte();
  const [focado, setFocado] = useState(false);
  const { cor } = useCorDoModulo();

  return (
    <View style={styles.grupo}>
      <Texto variante="destaque">{rotulo}</Texto>
      {ajuda ? <Texto variante="pequeno" suave>{ajuda}</Texto> : null}
      <TextInput
        ref={ref}
        accessibilityLabel={rotulo}
        accessibilityHint={ajuda}
        maxFontSizeMultiplier={multiplicadorMaximoDoSistema(nivel)}
        placeholderTextColor={cores.textoSuave}
        {...resto}
        onFocus={(e) => {
          setFocado(true);
          resto.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocado(false);
          resto.onBlur?.(e);
        }}
        style={[
          styles.campo,
          { fontSize: fonte.corpo * multiplicador },
          resto.multiline && styles.multilinha,
          focado && { borderColor: cor, borderWidth: 3 },
          erro ? { borderColor: cores.perigo } : null,
        ]}
      />
      {erro ? (
        <Texto accessibilityRole="alert" variante="pequeno" style={{ color: cores.perigo }}>
          {erro}
        </Texto>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: { gap: espaco.minimo + 2 },
  campo: {
    minHeight: ALVO_MINIMO,
    borderWidth: 2,
    borderColor: cores.borda,
    borderRadius: raio - 6,
    paddingHorizontal: espaco.medio,
    color: cores.texto,
    fontFamily: FAMILIA,
    backgroundColor: cores.superficie,
  },
  multilinha: { minHeight: ALVO_MINIMO * 1.6, paddingTop: espaco.medio, textAlignVertical: 'top' },
});
