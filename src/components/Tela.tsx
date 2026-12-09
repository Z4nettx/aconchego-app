import type { ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Texto } from '@/components/Texto';
import { cores, espaco } from '@/theme/tokens';

type Props = {
  titulo?: string;
  children: ReactNode;
};

/** Moldura padrão de tela: área segura, rolagem e título opcional. */
export function Tela({ titulo, children }: Props) {
  return (
    <SafeAreaView style={styles.area}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        {titulo ? <Texto variante="titulo">{titulo}</Texto> : null}
        {children}
      </ScrollView>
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
    gap: espaco.grande,
  },
});
