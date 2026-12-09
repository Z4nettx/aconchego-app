import { Pressable, StyleSheet, View } from 'react-native';

import { Texto } from '@/components/Texto';
import { ALVO_MINIMO, cores, espaco, raio } from '@/theme/tokens';

type Opcao<T> = { valor: T; rotulo: string };

type Props<T> = {
  opcoes: Opcao<T>[];
  marcadas: T[];
  aoTocar: (valor: T) => void;
  /** Várias marcadas (caixas) ou só uma (rádio). */
  multipla?: boolean;
  /** Lado a lado, para rótulos curtos como dias da semana. */
  emLinha?: boolean;
};

/** Botões grandes de escolha. A marcada tem fundo cheio e o texto "marcado" para o leitor. */
export function Opcoes<T extends string | number>({
  opcoes,
  marcadas,
  aoTocar,
  multipla = false,
  emLinha = false,
}: Props<T>) {
  return (
    <View
      style={[styles.lista, emLinha && styles.linha]}
      accessibilityRole={multipla ? undefined : 'radiogroup'}
    >
      {opcoes.map((opcao) => {
        const marcada = marcadas.includes(opcao.valor);
        return (
          <Pressable
            key={String(opcao.valor)}
            accessibilityRole={multipla ? 'checkbox' : 'radio'}
            accessibilityState={{ checked: marcada }}
            accessibilityLabel={opcao.rotulo}
            onPress={() => aoTocar(opcao.valor)}
            style={[styles.opcao, emLinha && styles.opcaoLinha, marcada && styles.marcada]}
          >
            <Texto
              variante="destaque"
              style={{ color: marcada ? cores.textoSobrePrimaria : cores.texto, textAlign: 'center' }}
            >
              {marcada && !emLinha ? `✓ ${opcao.rotulo}` : opcao.rotulo}
            </Texto>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  lista: { gap: espaco.pequeno },
  linha: { flexDirection: 'row', flexWrap: 'wrap' },
  opcao: {
    minHeight: ALVO_MINIMO,
    justifyContent: 'center',
    paddingHorizontal: espaco.medio,
    borderWidth: 2,
    borderColor: cores.borda,
    borderRadius: raio,
    backgroundColor: cores.superficie,
  },
  opcaoLinha: { minWidth: ALVO_MINIMO, flexGrow: 1 },
  marcada: { backgroundColor: cores.primaria, borderColor: cores.primaria },
});
