import { Modal, StyleSheet, View } from 'react-native';

import { BotaoGrande } from '@/components/BotaoGrande';
import { Texto } from '@/components/Texto';
import { cores, espaco, raio } from '@/theme/tokens';

type Props = {
  visivel: boolean;
  titulo: string;
  mensagem?: string;
  /** Use o verbo da ação, como "Sim, excluir" ou "Sim, recusar". Nunca "OK" (RNF-06). */
  rotuloConfirmar: string;
  rotuloCancelar?: string;
  /** Ação irreversível: o botão de confirmar fica vermelho. */
  perigosa?: boolean;
  onConfirmar: () => void;
  onCancelar: () => void;
};

export function ConfirmarAcao({
  visivel,
  titulo,
  mensagem,
  rotuloConfirmar,
  rotuloCancelar = 'Não, voltar',
  perigosa = false,
  onConfirmar,
  onCancelar,
}: Props) {
  return (
    <Modal
      visible={visivel}
      transparent
      animationType="fade"
      onRequestClose={onCancelar}
      accessibilityViewIsModal
    >
      <View style={styles.fundo}>
        <View style={styles.caixa}>
          <Texto variante="titulo">{titulo}</Texto>
          {mensagem ? <Texto>{mensagem}</Texto> : null}
          <View style={styles.botoes}>
            <BotaoGrande
              label={rotuloConfirmar}
              variante={perigosa ? 'perigo' : 'primario'}
              onPress={onConfirmar}
            />
            {/* "Não" fica por último, e o gesto de voltar do Android também cancela. */}
            <BotaoGrande label={rotuloCancelar} variante="secundario" onPress={onCancelar} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fundo: {
    flex: 1,
    justifyContent: 'center',
    padding: espaco.grande,
    backgroundColor: 'rgba(43, 33, 24, 0.7)',
  },
  caixa: {
    gap: espaco.medio,
    padding: espaco.grande,
    borderRadius: raio,
    backgroundColor: cores.superficie,
  },
  botoes: {
    gap: espaco.medio,
    marginTop: espaco.pequeno,
  },
});
