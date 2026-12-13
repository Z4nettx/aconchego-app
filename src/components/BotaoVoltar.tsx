import { ArrowLeft } from 'lucide-react-native';
import { Pressable, StyleSheet } from 'react-native';

import { Texto } from '@/components/Texto';
import { ALVO_MINIMO, cores, espaco, sombra } from '@/theme/tokens';

type Props = { onPress: () => void };

/**
 * Seta com a palavra "Voltar" escrita (RNF-04): sozinha, a seta não diz para onde leva.
 * Fica numa linha própria, acima do título, sempre no mesmo lugar.
 */
export function BotaoVoltar({ onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Voltar"
      accessibilityHint="Volta para a tela anterior"
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [styles.botao, pressed && { opacity: 0.8 }]}
    >
      <ArrowLeft size={26} color={cores.texto} strokeWidth={2.4} />
      <Texto variante="destaque" style={styles.texto}>
        Voltar
      </Texto>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  botao: {
    alignSelf: 'flex-start',
    minHeight: ALVO_MINIMO,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.pequeno,
    paddingLeft: espaco.medio - 2,
    paddingRight: espaco.grande - 4,
    borderRadius: ALVO_MINIMO / 2,
    borderWidth: 1,
    borderColor: cores.bordaLeve,
    backgroundColor: cores.superficie,
    ...sombra,
  },
  texto: { fontWeight: '700' },
});
