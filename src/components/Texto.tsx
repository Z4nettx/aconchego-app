import { Text, type TextProps } from 'react-native';

import { multiplicadorMaximoDoSistema } from '@/features/preferencias/tamanhoFonte';
import { useTamanhoFonte } from '@/features/preferencias/TamanhoFonteContext';
import { cores, FAMILIA, fonte } from '@/theme/tokens';

export type VarianteTexto = 'pequeno' | 'corpo' | 'destaque' | 'titulo';

// Hierarquia por peso: título 800, destaque 700, pequeno 500, corpo 400. O corpo fica
// regular para o negrito dos outros níveis se destacar.
const ESTILO_POR_VARIANTE = {
  pequeno: { fontSize: fonte.pequeno, lineHeight: fonte.pequeno * 1.45, fontWeight: '500' },
  corpo: { fontSize: fonte.corpo, lineHeight: fonte.corpo * 1.5, fontWeight: '400' },
  destaque: { fontSize: fonte.destaque, lineHeight: fonte.destaque * 1.4, fontWeight: '700' },
  titulo: { fontSize: fonte.titulo, lineHeight: fonte.titulo * 1.3, fontWeight: '800' },
} as const;

type Props = TextProps & {
  variante?: VarianteTexto;
  suave?: boolean;
};

export function Texto({ variante = 'corpo', suave = false, style, ...resto }: Props) {
  const { multiplicador, nivel } = useTamanhoFonte();
  const base = ESTILO_POR_VARIANTE[variante];

  return (
    <Text
      accessibilityRole={variante === 'titulo' ? 'header' : undefined}
      maxFontSizeMultiplier={multiplicadorMaximoDoSistema(nivel)}
      {...resto}
      style={[
        {
          fontFamily: FAMILIA,
          color: suave ? cores.textoSuave : cores.texto,
          fontSize: base.fontSize * multiplicador,
          lineHeight: base.lineHeight * multiplicador,
          fontWeight: base.fontWeight,
        },
        style,
      ]}
    />
  );
}
