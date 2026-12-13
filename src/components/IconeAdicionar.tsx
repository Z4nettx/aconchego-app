import { Plus, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

type Props = {
  /** O que vai ser adicionado: comprimido, estetoscópio, carteira... */
  Icone: LucideIcon;
  /** Cor do ícone (a do texto do botão). */
  cor: string;
  /** Cor do "mais", que fica dentro de um círculo na cor do ícone. */
  fundo: string;
};

/**
 * Ícone do item com um "mais" pequeno no canto, para ler "adicionar remédio" num olhar.
 * Decorativo: o texto do botão é que informa (RNF-05).
 */
export function IconeAdicionar({ Icone, cor, fundo }: Props) {
  return (
    <View
      style={styles.caixa}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      <Icone size={28} color={cor} strokeWidth={2.2} />
      <View style={[styles.mais, { backgroundColor: cor, borderColor: fundo }]}>
        <Plus size={13} color={fundo} strokeWidth={3.4} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  caixa: { width: 34, height: 34, justifyContent: 'center' },
  mais: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 19,
    height: 19,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
