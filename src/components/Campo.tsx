import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { Texto } from '@/components/Texto';
import { multiplicadorMaximoDoSistema } from '@/features/preferencias/tamanhoFonte';
import { useTamanhoFonte } from '@/features/preferencias/TamanhoFonteContext';
import { ALVO_MINIMO, cores, espaco, fonte, raio } from '@/theme/tokens';

type Props = Omit<TextInputProps, 'style'> & {
  /** Obrigatório: todo campo tem o nome escrito na tela, e não só um texto fantasma. */
  rotulo: string;
  erro?: string | null;
};

export function Campo({ rotulo, erro, ...resto }: Props) {
  const { multiplicador, nivel } = useTamanhoFonte();
  const [focado, setFocado] = useState(false);

  return (
    <View style={styles.grupo}>
      <Texto variante="destaque">{rotulo}</Texto>
      <TextInput
        accessibilityLabel={rotulo}
        maxFontSizeMultiplier={multiplicadorMaximoDoSistema(nivel)}
        {...resto}
        onFocus={() => setFocado(true)}
        onBlur={() => setFocado(false)}
        style={[
          styles.campo,
          { fontSize: fonte.corpo * multiplicador },
          focado && { borderColor: cores.primaria },
          erro ? { borderColor: cores.perigo } : null,
        ]}
      />
      {erro ? (
        <Texto accessibilityRole="alert" style={{ color: cores.perigo }}>
          {erro}
        </Texto>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: { gap: espaco.pequeno },
  campo: {
    minHeight: ALVO_MINIMO,
    borderWidth: 2,
    borderColor: cores.borda,
    borderRadius: raio,
    paddingHorizontal: espaco.medio,
    color: cores.texto,
    backgroundColor: cores.superficie,
  },
});
