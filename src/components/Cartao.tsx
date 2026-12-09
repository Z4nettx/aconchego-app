import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { cores, espaco, raio } from '@/theme/tokens';

type Props = { children: ReactNode; destaque?: boolean };

/** Bloco de conteúdo com fundo branco. `destaque` usa a borda na cor principal. */
export function Cartao({ children, destaque = false }: Props) {
  return <View style={[styles.cartao, destaque && styles.destaque]}>{children}</View>;
}

const styles = StyleSheet.create({
  cartao: {
    gap: espaco.medio,
    padding: espaco.grande,
    borderWidth: 2,
    borderColor: cores.borda,
    borderRadius: raio,
    backgroundColor: cores.superficie,
  },
  destaque: { borderColor: cores.primaria, borderWidth: 3 },
});
