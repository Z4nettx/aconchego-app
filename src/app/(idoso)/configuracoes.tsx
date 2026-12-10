import { router } from 'expo-router';
import { AArrowDown, AArrowUp } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { BotaoGrande } from '@/components/BotaoGrande';
import { Cartao } from '@/components/Cartao';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { rotuloDoNivel } from '@/features/preferencias/tamanhoFonte';
import { useTamanhoFonte } from '@/features/preferencias/TamanhoFonteContext';
import { BotaoSair } from '@/features/sessao/BotaoSair';
import { OpcaoDigital } from '@/features/trava/OpcaoDigital';
import { cores, espaco } from '@/theme/tokens';

// RNF-01: a letra muda em degraus, com o resultado aparecendo na hora.
export default function Configuracoes() {
  const { nivel, aumentar, diminuir, podeAumentar, podeDiminuir } = useTamanhoFonte();

  return (
    <Tela titulo="Configurações" aoVoltar={() => router.back()}>
      <Cartao>
        <Texto variante="destaque" accessibilityRole="header">
          Tamanho da letra
        </Texto>
        <Texto accessibilityLiveRegion="polite">Agora está em {rotuloDoNivel(nivel)}.</Texto>
        <View style={styles.botoes}>
          <View style={styles.metade}>
            <BotaoGrande
              label="Diminuir"
              variante="secundario"
              icone={<AArrowDown size={24} color={cores.primaria} />}
              desabilitado={!podeDiminuir}
              onPress={diminuir}
            />
          </View>
          <View style={styles.metade}>
            <BotaoGrande
              label="Aumentar"
              icone={<AArrowUp size={24} color={cores.textoSobrePrimaria} />}
              desabilitado={!podeAumentar}
              onPress={aumentar}
            />
          </View>
        </View>
        <View style={styles.amostra}>
          <Texto>Assim fica um texto do Aconchego. Escolha o tamanho que for mais confortável.</Texto>
        </View>
      </Cartao>
      <OpcaoDigital />
      <BotaoSair />
    </Tela>
  );
}

const styles = StyleSheet.create({
  botoes: { flexDirection: 'row', gap: espaco.pequeno },
  metade: { flex: 1 },
  amostra: { padding: espaco.medio, borderRadius: 14, backgroundColor: cores.superficieSuave },
});
