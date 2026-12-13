import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { CartaoToque } from '@/components/CartaoToque';
import { IconeRedondo } from '@/components/IconeRedondo';
import { Texto } from '@/components/Texto';
import { useCorDoModulo } from '@/theme/CorDoModulo';
import { espaco } from '@/theme/tokens';

type Props = {
  titulo: string;
  /** Uma frase dizendo o que tem lá dentro. */
  descricao: string;
  Icone: LucideIcon;
  onPress: () => void;
  /** Número em destaque (ex.: mensagens novas). */
  contador?: string;
};

/**
 * Cartão grande que abre uma parte interna do módulo (RN-68): ícone, nome, o que tem
 * lá dentro e uma seta. Substitui as abas, que pediam arrastar ou achar o trilho no topo.
 */
export function CartaoParte({ titulo, descricao, Icone, onPress, contador }: Props) {
  const { cor, fundo } = useCorDoModulo();
  return (
    <CartaoToque
      rotulo={`${titulo}. ${descricao}${contador ? `. ${contador}` : ''}. Toque para abrir.`}
      onPress={onPress}
      corDestaque={cor}
    >
      <View style={styles.linha}>
        <IconeRedondo Icone={Icone} cor={cor} fundo={fundo} tamanho={56} />
        <View style={styles.textos}>
          <Texto variante="destaque" style={{ color: cor, fontWeight: '800' }}>
            {titulo}
          </Texto>
          <Texto variante="pequeno" suave>
            {descricao}
          </Texto>
          {contador ? (
            <Texto variante="pequeno" style={{ color: cor, fontWeight: '700' }}>
              {contador}
            </Texto>
          ) : null}
        </View>
        <ChevronRight size={30} color={cor} strokeWidth={2.6} />
      </View>
    </CartaoToque>
  );
}

const styles = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', gap: espaco.medio, paddingVertical: espaco.pequeno },
  textos: { flex: 1, gap: 2 },
});
