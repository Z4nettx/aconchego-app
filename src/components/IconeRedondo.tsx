import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

type Props = { Icone: LucideIcon; cor: string; fundo: string; tamanho?: number };

/** Ícone decorativo num círculo colorido. O texto ao lado é que informa (RNF-05). */
export function IconeRedondo({ Icone, cor, fundo, tamanho = 48 }: Props) {
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={{
        width: tamanho,
        height: tamanho,
        borderRadius: tamanho / 2,
        backgroundColor: fundo,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icone size={tamanho * 0.52} color={cor} strokeWidth={2.2} />
    </View>
  );
}
