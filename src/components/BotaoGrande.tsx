import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Texto } from '@/components/Texto';
import { ALVO_MINIMO, cores, espaco, raio } from '@/theme/tokens';

export type VarianteBotao = 'primario' | 'secundario' | 'perigo';

type Props = {
  /** Obrigatório: todo botão tem texto visível, mesmo quando há ícone (RNF-05). */
  label: string;
  onPress: () => void;
  variante?: VarianteBotao;
  /** Ícone opcional, mostrado ao lado do texto. Nunca substitui o rótulo. */
  icone?: ReactNode;
  desabilitado?: boolean;
  testID?: string;
};

const FUNDO = {
  primario: cores.primaria,
  secundario: cores.superficie,
  perigo: cores.perigo,
} as const;

const COR_TEXTO = {
  primario: cores.textoSobrePrimaria,
  secundario: cores.primaria,
  perigo: cores.textoSobrePerigo,
} as const;

export function BotaoGrande({
  label,
  onPress,
  variante = 'primario',
  icone,
  desabilitado = false,
  testID,
}: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: desabilitado }}
      disabled={desabilitado}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.botao,
        {
          backgroundColor: FUNDO[variante],
          borderColor: variante === 'secundario' ? cores.primaria : FUNDO[variante],
          opacity: desabilitado ? 0.5 : pressed ? 0.85 : 1,
        },
      ]}
    >
      <View style={styles.conteudo}>
        {icone}
        <Texto variante="destaque" style={[styles.texto, { color: COR_TEXTO[variante] }]}>
          {label}
        </Texto>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  botao: {
    minHeight: ALVO_MINIMO,
    paddingHorizontal: espaco.grande,
    paddingVertical: espaco.medio,
    borderRadius: raio,
    borderWidth: 2,
    justifyContent: 'center',
  },
  conteudo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: espaco.pequeno,
  },
  // Texto longo quebra linha em vez de ser cortado com reticências.
  texto: {
    flexShrink: 1,
    textAlign: 'center',
  },
});
