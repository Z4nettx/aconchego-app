import { BellRing, Send } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/Aviso';
import { BotaoGrande } from '@/components/BotaoGrande';
import { Campo } from '@/components/Campo';
import { Texto } from '@/components/Texto';
import { ALVO_MINIMO, cores, espaco, raio } from '@/theme/tokens';

import { alertarTodos, FRASES_ALERTA, LIMITE_TEXTO } from './mensagens';

type Props = { visivel: boolean; aoFechar: () => void };

/**
 * RN-77: a mesma mensagem para todos os cuidadores. Escolher a frase não envia: o envio
 * é um segundo toque, para um esbarrão não assustar a família.
 */
export function ModalAlerta({ visivel, aoFechar }: Props) {
  const [frase, setFrase] = useState<string | null>(null);
  const [extra, setExtra] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [enviadoPara, setEnviadoPara] = useState<number | null>(null);

  const texto = [frase, extra.trim()].filter(Boolean).join('. ');

  const fechar = () => {
    setFrase(null);
    setExtra('');
    setErro(null);
    setEnviadoPara(null);
    aoFechar();
  };

  const enviar = async () => {
    if (!texto) return setErro('Escolha uma frase ou escreva a mensagem.');
    setEnviando(true);
    const { total, erro: falha } = await alertarTodos(texto);
    setEnviando(false);
    setErro(falha);
    if (!falha) setEnviadoPara(total);
  };

  return (
    <Modal visible={visivel} transparent animationType="fade" onRequestClose={fechar} accessibilityViewIsModal>
      <View style={styles.fundo}>
        <ScrollView contentContainerStyle={styles.rolagem} keyboardShouldPersistTaps="handled">
          <View style={styles.caixa}>
            <View style={styles.cabecalho}>
              <BellRing size={30} color={cores.perigo} />
              <Texto variante="titulo" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.flex}>
                Alerta para todos
              </Texto>
            </View>

            {enviadoPara !== null ? (
              <>
                <Texto variante="destaque" accessibilityLiveRegion="polite">
                  Enviado para {enviadoPara === 1 ? 'o seu cuidador' : `os seus ${enviadoPara} cuidadores`}.
                </Texto>
                <Texto>&quot;{texto}&quot;</Texto>
                <Texto suave>Se for uma emergência, ligue também para o 192 (SAMU).</Texto>
                <BotaoGrande label="Fechar" onPress={fechar} />
              </>
            ) : (
              <>
                <Texto>Escolha uma frase. Ela vai para todos que cuidam de você.</Texto>
                <View style={styles.frases} accessibilityRole="radiogroup">
                  {FRASES_ALERTA.map((f) => {
                    const marcada = f === frase;
                    return (
                      <Pressable
                        key={f}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: marcada }}
                        accessibilityLabel={f}
                        onPress={() => setFrase(marcada ? null : f)}
                        style={[styles.frase, marcada && styles.fraseMarcada]}
                      >
                        <Texto
                          variante="destaque"
                          style={{ color: marcada ? cores.textoSobrePerigo : cores.texto, textAlign: 'center' }}
                        >
                          {f}
                        </Texto>
                      </Pressable>
                    );
                  })}
                </View>
                <Campo
                  rotulo="Quer escrever mais alguma coisa? (opcional)"
                  placeholder="Escreva a sua mensagem aqui, se quiser"
                  value={extra}
                  onChangeText={setExtra}
                  maxLength={LIMITE_TEXTO - 60}
                  multiline
                />
                <Aviso texto={erro} />
                <BotaoGrande
                  label={enviando ? 'Enviando...' : 'Enviar para todos'} Icone={Send}
                  variante="perigo"
                  icone={<BellRing size={24} color={cores.textoSobrePerigo} />}
                  desabilitado={enviando || !texto}
                  onPress={() => void enviar()}
                />
                <BotaoGrande label="Cancelar" variante="secundario" onPress={fechar} />
              </>
            )}
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fundo: { flex: 1, backgroundColor: 'rgba(43, 33, 24, 0.7)' },
  rolagem: { flexGrow: 1, justifyContent: 'center', padding: espaco.medio },
  caixa: { gap: espaco.medio, padding: espaco.grande, borderRadius: raio, backgroundColor: cores.superficie },
  cabecalho: { flexDirection: 'row', alignItems: 'center', gap: espaco.medio },
  flex: { flex: 1 },
  frases: { gap: espaco.pequeno },
  frase: {
    minHeight: ALVO_MINIMO,
    justifyContent: 'center',
    paddingHorizontal: espaco.medio,
    paddingVertical: espaco.pequeno,
    borderWidth: 2,
    borderColor: cores.perigo,
    borderRadius: raio,
    backgroundColor: cores.superficie,
  },
  fraseMarcada: { backgroundColor: cores.perigo },
});
