import { Mic, Square } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/Aviso';
import { BotaoGrande } from '@/components/BotaoGrande';
import { Texto } from '@/components/Texto';
import { useOuvir } from '@/features/voz/useOuvir';
import { useCorDoModulo } from '@/theme/CorDoModulo';
import { espaco, raio } from '@/theme/tokens';

type Props = {
  /** Texto do botão parado, ex.: "Falar a resposta". */
  rotulo?: string;
  aoOuvir: (texto: string) => void;
  /** O que foi ouvido por último, para a pessoa conferir. */
  ouvido?: string | null;
  /** Aviso quando o app ouviu mas não entendeu. */
  naoEntendi?: string | null;
  /** Botão cheio, para quando falar é o jeito principal de responder. */
  destaque?: boolean;
};

/** Microfone grande: toque, fale, e a resposta aparece preenchida na tela. */
export function BotaoFalar({ rotulo = 'Falar a resposta', aoOuvir, ouvido, naoEntendi, destaque }: Props) {
  const { cor, fundo } = useCorDoModulo();
  const { estado, erro, ouvir, parar } = useOuvir(aoOuvir);
  const ouvindo = estado === 'ouvindo';

  return (
    <View style={styles.grupo}>
      <BotaoGrande
        variante={ouvindo || destaque ? 'primario' : 'secundario'}
        Icone={ouvindo ? Square : Mic}
        label={ouvindo ? 'Estou ouvindo. Fale agora' : rotulo}
        onPress={ouvindo ? parar : () => void ouvir()}
      />
      {ouvindo ? (
        <Texto variante="pequeno" suave style={styles.centro}>
          Quando terminar de falar, espere um pouco. Para cancelar, toque de novo.
        </Texto>
      ) : null}
      {ouvido && !ouvindo ? (
        <View style={[styles.ouvido, { backgroundColor: fundo }]} accessible accessibilityLiveRegion="polite">
          <Texto variante="pequeno" suave>
            Eu ouvi:
          </Texto>
          <Texto style={{ color: cor, fontWeight: '700' }}>“{ouvido}”</Texto>
        </View>
      ) : null}
      <Aviso texto={ouvindo ? null : (erro ?? naoEntendi ?? null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: { gap: espaco.pequeno },
  centro: { textAlign: 'center' },
  ouvido: { padding: espaco.medio, borderRadius: raio - 6, gap: 2 },
});
