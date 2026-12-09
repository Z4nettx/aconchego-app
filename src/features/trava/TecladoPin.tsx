import { Pressable, StyleSheet, View } from 'react-native';

import { Texto } from '@/components/Texto';
import { cores, espaco, raio } from '@/theme/tokens';

import { TAMANHO_PIN } from './trava';

const TECLAS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'apagar'];

type Props = { valor: string; aoMudar: (valor: string) => void; desativado?: boolean };

/** Teclas grandes na própria tela, sem depender do teclado do celular. */
export function TecladoPin({ valor, aoMudar, desativado = false }: Props) {
  return (
    <View style={styles.bloco}>
      <View
        accessible
        accessibilityLabel={`${valor.length} de ${TAMANHO_PIN} números digitados`}
        style={styles.pontos}
      >
        {Array.from({ length: TAMANHO_PIN }, (_, i) => (
          <View key={i} style={[styles.ponto, i < valor.length && styles.pontoCheio]} />
        ))}
      </View>

      <View style={styles.grade}>
        {TECLAS.map((tecla) =>
          tecla === '' ? (
            <View key="vazia" style={styles.espaco} />
          ) : (
            <Pressable
              key={tecla}
              accessibilityRole="button"
              accessibilityLabel={tecla === 'apagar' ? 'Apagar' : tecla}
              disabled={desativado}
              onPress={() => {
                if (tecla === 'apagar') aoMudar(valor.slice(0, -1));
                else if (valor.length < TAMANHO_PIN) aoMudar(valor + tecla);
              }}
              style={({ pressed }) => [styles.tecla, pressed && styles.apertada]}
            >
              <Texto variante={tecla === 'apagar' ? 'corpo' : 'titulo'}>
                {tecla === 'apagar' ? 'Apagar' : tecla}
              </Texto>
            </Pressable>
          ),
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bloco: { gap: espaco.grande },
  pontos: { flexDirection: 'row', justifyContent: 'center', gap: espaco.medio },
  ponto: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: cores.primaria },
  pontoCheio: { backgroundColor: cores.primaria },
  grade: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: espaco.pequeno },
  tecla: {
    width: '31%',
    minHeight: 72,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: cores.borda,
    borderRadius: raio,
    backgroundColor: cores.superficie,
  },
  apertada: { borderColor: cores.primaria },
  espaco: { width: '31%' },
});
