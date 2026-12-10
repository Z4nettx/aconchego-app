import { Text, type TextProps } from 'react-native';

import { multiplicadorMaximoDoSistema } from '@/features/preferencias/tamanhoFonte';
import { useTamanhoFonte } from '@/features/preferencias/TamanhoFonteContext';
import { cores, fonte } from '@/theme/tokens';

export type VarianteTexto = 'pequeno' | 'corpo' | 'destaque' | 'titulo';

const ESTILO_POR_VARIANTE = {
  pequeno: { fontSize: fonte.pequeno, lineHeight: fonte.pequeno * 1.35, fontWeight: '500' },
  corpo: { fontSize: fonte.corpo, lineHeight: fonte.corpo * 1.4, fontWeight: '400' },
  destaque: { fontSize: fonte.destaque, lineHeight: fonte.destaque * 1.3, fontWeight: '600' },
  titulo: { fontSize: fonte.titulo, lineHeight: fonte.titulo * 1.25, fontWeight: '700' },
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
