import { router } from 'expo-router';
import { AArrowDown, AArrowUp, ALargeSmall, type LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { Cartao } from '@/components/Cartao';
import { IconeRedondo } from '@/components/IconeRedondo';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { rotuloDoNivel } from '@/features/preferencias/tamanhoFonte';
import { useTamanhoFonte } from '@/features/preferencias/TamanhoFonteContext';
import { BotaoSair } from '@/features/sessao/BotaoSair';
import { OpcaoDigital } from '@/features/trava/OpcaoDigital';
import { useCorDoModulo } from '@/theme/CorDoModulo';
import { ALVO_MINIMO, cores, espaco, raio } from '@/theme/tokens';

// RNF-01: a letra muda em degraus, com o resultado aparecendo na hora.
export default function Configuracoes() {
  const { nivel, aumentar, diminuir, podeAumentar, podeDiminuir } = useTamanhoFonte();
  const { cor, fundo } = useCorDoModulo();

  return (
    <Tela titulo="Configurações" aoVoltar={() => router.back()}>
      <Cartao>
        <View style={styles.cabecalho}>
          <IconeRedondo Icone={ALargeSmall} cor={cor} fundo={fundo} />
          <Texto variante="destaque" accessibilityRole="header" style={styles.flex}>
            Tamanho da letra
          </Texto>
        </View>
        <View style={styles.controle}>
          <BotaoLetra
            Icone={AArrowDown}
            texto="Diminuir"
            rotulo="Diminuir a letra"
            desabilitado={!podeDiminuir}
            onPress={diminuir}
          />
          <Texto
            variante="titulo"
            accessibilityRole="text"
            accessibilityLiveRegion="polite"
            accessibilityLabel={`Letra em ${rotuloDoNivel(nivel)}`}
            style={[styles.nivel, { color: cor }]}
          >
            {rotuloDoNivel(nivel)}
          </Texto>
          <BotaoLetra
            Icone={AArrowUp}
            texto="Aumentar"
            rotulo="Aumentar a letra"
            desabilitado={!podeAumentar}
            onPress={aumentar}
          />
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

type PropsBotao = {
  Icone: LucideIcon;
  texto: string;
  rotulo: string;
  desabilitado: boolean;
  onPress: () => void;
};

/**
 * Botão quadrado com ícone em cima e texto curto embaixo: cresce em altura com a letra e
 * nunca precisa de mais largura do que a de uma palavra.
 */
function BotaoLetra({ Icone, texto, rotulo, desabilitado, onPress }: PropsBotao) {
  const { cor } = useCorDoModulo();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      accessibilityState={{ disabled: desabilitado }}
      disabled={desabilitado}
      onPress={onPress}
      style={({ pressed }) => [
        styles.botao,
        { backgroundColor: cor, opacity: desabilitado ? 0.35 : pressed ? 0.85 : 1 },
      ]}
    >
      <Icone size={30} color={cores.textoSobrePrimaria} strokeWidth={2.4} />
      <Texto variante="pequeno" numberOfLines={1} adjustsFontSizeToFit style={styles.textoBotao}>
        {texto}
      </Texto>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cabecalho: { flexDirection: 'row', alignItems: 'center', gap: espaco.medio },
  flex: { flex: 1 },
  controle: { flexDirection: 'row', alignItems: 'center', gap: espaco.pequeno },
  botao: {
    flex: 1,
    minHeight: ALVO_MINIMO + 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: espaco.pequeno,
    paddingHorizontal: espaco.minimo,
    borderRadius: raio,
  },
  textoBotao: { color: cores.textoSobrePrimaria, fontWeight: '700' },
  nivel: { minWidth: 76, textAlign: 'center' },
  amostra: { padding: espaco.medio, borderRadius: 14, backgroundColor: cores.superficieSuave },
});
