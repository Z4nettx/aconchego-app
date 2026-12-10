import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { Texto } from '@/components/Texto';
import { useCorDoModulo } from '@/theme/CorDoModulo';
import { ALVO_MINIMO, cores, espaco, raio } from '@/theme/tokens';

type Acao = { rotulo: string; Icone: LucideIcon; aoTocar: () => void };

type Props = {
  titulo: string;
  /** Cor da ação; sem ela, a do módulo. */
  cor?: string;
  /** Botão curto ao lado do título (ex.: "Adicionar" em Remédios de hoje). */
  acao?: Acao;
};

/** Título de seção com uma ação opcional à direita. */
export function TituloSecao({ titulo, cor: corPropria, acao }: Props) {
  const doModulo = useCorDoModulo().cor;
  const cor = corPropria ?? doModulo;
  return (
    <View style={styles.linha}>
      <Texto
        variante="destaque"
        accessibilityRole="header"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        style={styles.titulo}
      >
        {titulo}
      </Texto>
      {acao ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={acao.rotulo}
          onPress={acao.aoTocar}
          hitSlop={4}
          style={({ pressed }) => [styles.acao, { backgroundColor: cor, opacity: pressed ? 0.85 : 1 }]}
        >
          <acao.Icone size={22} color={cores.textoSobrePrimaria} strokeWidth={2.6} />
          <Texto variante="pequeno" style={styles.textoAcao}>
            {acao.rotulo.split(' ')[0]}
          </Texto>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', gap: espaco.medio, marginTop: espaco.pequeno },
  titulo: { flex: 1, fontWeight: '700' },
  acao: {
    minHeight: ALVO_MINIMO - 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: espaco.medio,
    borderRadius: raio,
  },
  textoAcao: { color: cores.textoSobrePrimaria, fontWeight: '700' },
});
