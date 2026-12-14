import { Minus, Plus } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { Texto } from '@/components/Texto';
import { useCorDoModulo } from '@/theme/CorDoModulo';
import { ALVO_MINIMO, cores, espaco, raio } from '@/theme/tokens';

type Props = {
  valor: number;
  aoMudar: (valor: number) => void;
  /** Quanto cada toque soma ou tira. */
  passo?: number;
  minimo?: number;
  maximo?: number;
  /** Como mostrar o número: "1 e meio comprimido", "10 dias". */
  formatar: (valor: number) => string;
  /** O que o leitor de tela fala, ex.: "Quantidade". */
  rotulo: string;
};

/** Número grande no meio, com botões de menos e mais de 64pt dos lados. Sem teclado. */
export function Contador({ valor, aoMudar, passo = 1, minimo = passo, maximo = 999, formatar, rotulo }: Props) {
  const { cor, fundo } = useCorDoModulo();
  const mudar = (delta: number) => {
    const novo = Math.round((valor + delta) * 100) / 100;
    if (novo >= minimo && novo <= maximo) aoMudar(novo);
  };
  return (
    <View
      style={styles.linha}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={rotulo}
      accessibilityValue={{ text: formatar(valor) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => mudar(e.nativeEvent.actionName === 'increment' ? passo : -passo)}
    >
      <Pressable
        accessibilityLabel="Menos"
        onPress={() => mudar(-passo)}
        disabled={valor - passo < minimo}
        style={({ pressed }) => [
          styles.botao,
          { backgroundColor: fundo, borderColor: cor, opacity: valor - passo < minimo ? 0.35 : pressed ? 0.7 : 1 },
        ]}
      >
        <Minus size={32} color={cor} strokeWidth={3} />
      </Pressable>
      <View style={styles.valor}>
        <Texto variante="titulo" style={{ color: cor, textAlign: 'center' }}>
          {formatar(valor)}
        </Texto>
      </View>
      <Pressable
        accessibilityLabel="Mais"
        onPress={() => mudar(passo)}
        disabled={valor + passo > maximo}
        style={({ pressed }) => [
          styles.botao,
          { backgroundColor: cor, borderColor: cor, opacity: valor + passo > maximo ? 0.35 : pressed ? 0.7 : 1 },
        ]}
      >
        <Plus size={32} color={cores.textoSobrePrimaria} strokeWidth={3} />
      </Pressable>
    </View>
  );
}

const TAMANHO = ALVO_MINIMO + 8;

const styles = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', gap: espaco.medio },
  botao: {
    width: TAMANHO,
    height: TAMANHO,
    borderRadius: raio,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  valor: { flex: 1 },
});
