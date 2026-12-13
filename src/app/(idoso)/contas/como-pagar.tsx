import { router } from 'expo-router';
import { ShieldAlert } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Cartao } from '@/components/Cartao';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { AVISO_GOLPE, PASSOS_COMO_PAGAR } from '@/content/comoPagar';
import { cores, espaco, modulos } from '@/theme/tokens';

const { cor: COR } = modulos.contas;

// RN-74: passos curtos e numerados, com o aviso de golpe no fim.
export default function ComoPagar() {
  return (
    <Tela
      titulo="Como pagar uma conta"
      subtitulo="Você paga pelo aplicativo do seu banco. O Aconchego não paga nada e nunca pede senha. Siga os passos abaixo, um de cada vez."
      aoVoltar={() => router.back()}
    >
      {PASSOS_COMO_PAGAR.map((passo, i) => (
        <Cartao key={passo.titulo}>
          <View style={styles.linha}>
            <View style={styles.numero} accessibilityElementsHidden importantForAccessibility="no">
              <Texto variante="destaque" style={{ color: cores.textoSobrePrimaria }}>
                {i + 1}
              </Texto>
            </View>
            <Texto variante="destaque" style={styles.flex}>
              {`Passo ${i + 1}: ${passo.titulo}`}
            </Texto>
          </View>
          <Texto>{passo.texto}</Texto>
        </Cartao>
      ))}
      <Cartao corDestaque={cores.perigo}>
        <View style={styles.linha}>
          <ShieldAlert size={26} color={cores.perigo} />
          <Texto variante="destaque" style={{ color: cores.perigo, fontWeight: '700' }}>
            Cuidado com golpes
          </Texto>
        </View>
        <Texto>{AVISO_GOLPE}</Texto>
      </Cartao>
    </Tela>
  );
}

const styles = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', gap: espaco.medio },
  flex: { flex: 1 },
  numero: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COR,
  },
});
