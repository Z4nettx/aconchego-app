import { StyleSheet, View } from 'react-native';

import { Texto } from '@/components/Texto';
import { modulos } from '@/theme/tokens';

const { cor: COR, fundo: FUNDO } = modulos.cuidador;

const inicial = (nome: string) => nome.trim().charAt(0).toUpperCase() || '?';

/** Círculo com a inicial do cuidador. Decorativo: o nome vem escrito ao lado. */
export function Avatar({ nome }: { nome: string }) {
  return (
    <View style={styles.avatar} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Texto variante="titulo" style={{ color: COR }}>
        {inicial(nome)}
      </Texto>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: FUNDO,
  },
});
