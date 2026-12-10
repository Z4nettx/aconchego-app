import type { ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { useCorDoModulo } from '@/theme/CorDoModulo';
import { cores, espaco, raio, sombra } from '@/theme/tokens';

type Props = {
  children: ReactNode;
  /** Borda na cor indicada (a do módulo, por exemplo). */
  corDestaque?: string;
  destaque?: boolean;
  style?: ViewStyle;
};

/** Bloco de conteúdo branco, com sombra leve. `destaque` usa a borda na cor principal. */
export function Cartao({ children, destaque = false, corDestaque, style }: Props) {
  const doModulo = useCorDoModulo().cor;
  const cor = corDestaque ?? (destaque ? doModulo : null);
  return (
    <View style={[styles.cartao, cor ? { borderColor: cor, borderWidth: 2 } : null, style]}>
      {children}
    </View>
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
});
