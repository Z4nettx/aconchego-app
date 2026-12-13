import { StyleSheet } from 'react-native';

import { Texto } from '@/components/Texto';
import { espaco } from '@/theme/tokens';

type Props = {
  titulo: string;
  /** Cor do título, para chamar atenção (ex.: contas atrasadas). Sem ela, a cor do texto. */
  cor?: string;
};

/** Título de seção, lido como cabeçalho pelo leitor de tela. */
export function TituloSecao({ titulo, cor }: Props) {
  return (
    <Texto
      variante="destaque"
      accessibilityRole="header"
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.7}
      style={[styles.titulo, cor ? { color: cor } : null]}
    >
      {titulo}
    </Texto>
  );
}

const styles = StyleSheet.create({
  titulo: { fontWeight: '700', marginTop: espaco.pequeno },
});
