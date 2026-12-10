import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet } from 'react-native';

import { ALVO_MINIMO, cores, sombra } from '@/theme/tokens';

type Props = {
  Icone: LucideIcon;
  /** Obrigatório: o nome que o leitor de tela fala (RNF-05). */
  rotulo: string;
  onPress: () => void;
  cor?: string;
  fundo?: string;
  desabilitado?: boolean;
};

/** Botão redondo só com ícone (engrenagem, voltar, tirar). Alvo de 56pt. */
export function BotaoIcone({ Icone, rotulo, onPress, cor = cores.texto, fundo = cores.superficie, desabilitado }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      accessibilityState={{ disabled: !!desabilitado }}
      disabled={desabilitado}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [
        styles.botao,
        { backgroundColor: fundo, opacity: desabilitado ? 0.4 : pressed ? 0.8 : 1 },
      ]}
    >
      <Icone size={26} color={cor} strokeWidth={2.2} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  botao: {
    width: ALVO_MINIMO,
    height: ALVO_MINIMO,
    borderRadius: ALVO_MINIMO / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: cores.bordaLeve,
    ...sombra,
  },
});
