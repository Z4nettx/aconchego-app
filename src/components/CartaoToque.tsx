import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { cores, espaco, raio } from '@/theme/tokens';

type Props = {
  /** O que o leitor de tela fala: o conteúdo inteiro do cartão, em uma frase. */
  rotulo: string;
  onPress?: () => void;
  children: ReactNode;
  destaque?: boolean;
  /** Borda vermelha, para o que venceu ou atrasou. */
  alerta?: boolean;
};

/** Cartão que abre algo ao toque. Sem `onPress`, vira cartão comum e não finge ser botão. */
export function CartaoToque({ rotulo, onPress, children, destaque, alerta }: Props) {
  const estilo = [styles.cartao, destaque && styles.destaque, alerta && styles.alerta];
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
      style={({ pressed }) => [...estilo, pressed && { opacity: 0.85 }]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cartao: {
    gap: espaco.pequeno,
    padding: espaco.grande,
    borderWidth: 2,
    borderColor: cores.borda,
    borderRadius: raio,
    backgroundColor: cores.superficie,
  },
  destaque: { borderColor: cores.primaria, borderWidth: 3 },
  alerta: { borderColor: cores.perigo, borderWidth: 3 },
});
