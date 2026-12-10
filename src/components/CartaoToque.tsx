import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { cores, espaco, raio, sombra } from '@/theme/tokens';

type Props = {
  /** O que o leitor de tela fala: o conteúdo inteiro do cartão, em uma frase. */
  rotulo: string;
  onPress?: () => void;
  children: ReactNode;
  /** Borda na cor indicada (a do módulo, por exemplo). */
  corDestaque?: string;
  /** Borda e fundo de alerta, para o que venceu. */
  alerta?: boolean;
  style?: ViewStyle;
};

/** Cartão que abre algo ao toque. Sem `onPress`, vira cartão comum e não finge ser botão. */
export function CartaoToque({ rotulo, onPress, children, corDestaque, alerta, style }: Props) {
  const estilo = [
    styles.cartao,
    corDestaque ? { borderColor: corDestaque, borderWidth: 2 } : null,
    alerta ? styles.alerta : null,
    style,
  ];
  if (!onPress) {
    return (
      <View style={estilo} accessible accessibilityLabel={rotulo}>
        {children}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      onPress={onPress}
      style={({ pressed }) => [...estilo, pressed && { opacity: 0.85, transform: [{ scale: 0.99 }] }]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cartao: {
    gap: espaco.pequeno,
    padding: espaco.medio,
    borderWidth: 1,
    borderColor: cores.bordaLeve,
    borderRadius: raio,
    backgroundColor: cores.superficie,
    ...sombra,
  },
  alerta: { borderColor: cores.perigo, borderWidth: 2, backgroundColor: cores.fundoPerigo },
});
