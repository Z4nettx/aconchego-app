import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { Texto } from '@/components/Texto';
import { useCorDoModulo } from '@/theme/CorDoModulo';
import { ALVO_MINIMO, cores, espaco, raio } from '@/theme/tokens';

type Opcao<T> = { valor: T; rotulo: string; Icone?: LucideIcon };

type Props<T> = {
  opcoes: Opcao<T>[];
  marcadas: T[];
  aoTocar: (valor: T) => void;
  /** Várias marcadas (caixas) ou só uma (rádio). */
  multipla?: boolean;
  /** Cor da opção marcada (a do módulo). */
  cor?: string;
  /** Duas por linha, para listas longas como categorias. */
  colunas?: 1 | 2 | 'auto';
};

/** Escolhas em pílulas. A marcada fica cheia na cor do módulo, com "marcado" para o leitor. */
export function Opcoes<T extends string | number>({
  opcoes,
  marcadas,
  aoTocar,
  multipla = false,
  cor: corPropria,
  colunas = 'auto',
}: Props<T>) {
  const doModulo = useCorDoModulo().cor;
  const cor = corPropria ?? doModulo;
  return (
    <View style={styles.lista} accessibilityRole={multipla ? undefined : 'radiogroup'}>
      {opcoes.map((opcao) => {
        const marcada = marcadas.includes(opcao.valor);
        const corTexto = marcada ? cores.textoSobrePrimaria : cores.texto;
        return (
          <Pressable
            key={String(opcao.valor)}
            accessibilityRole={multipla ? 'checkbox' : 'radio'}
            accessibilityState={{ checked: marcada }}
            accessibilityLabel={opcao.rotulo}
            onPress={() => aoTocar(opcao.valor)}
            style={[
              styles.opcao,
              colunas === 1 && styles.inteira,
              colunas === 2 && styles.metade,
              marcada && { backgroundColor: cor, borderColor: cor },
            ]}
          >
            {opcao.Icone ? <opcao.Icone size={20} color={marcada ? corTexto : cor} strokeWidth={2.2} /> : null}
            <Texto style={[styles.texto, { color: corTexto, fontWeight: marcada ? '700' : '500' }]}>
              {opcao.rotulo}
            </Texto>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  lista: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.pequeno },
  opcao: {
    minHeight: ALVO_MINIMO - 4,
    minWidth: ALVO_MINIMO,
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: espaco.pequeno,
    paddingHorizontal: espaco.medio,
    paddingVertical: espaco.pequeno,
    borderWidth: 1.5,
    borderColor: cores.borda,
    borderRadius: raio,
    backgroundColor: cores.superficie,
  },
  inteira: { flexBasis: '100%' },
  metade: { flexBasis: '45%' },
  texto: { textAlign: 'center', flexShrink: 1 },
});
