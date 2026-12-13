import { ArrowLeft, BellRing, Send } from 'lucide-react-native';
import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Aviso } from '@/components/Aviso';
import { BotaoIcone } from '@/components/BotaoIcone';
import { Texto } from '@/components/Texto';
import { multiplicadorMaximoDoSistema } from '@/features/preferencias/tamanhoFonte';
import { useTamanhoFonte } from '@/features/preferencias/TamanhoFonteContext';
import { useCorDoModulo } from '@/theme/CorDoModulo';
import { ALVO_MINIMO, cores, espaco, FAMILIA, fonte, raio } from '@/theme/tokens';

import { quandoFoi } from './formatar';
import { LIMITE_TEXTO } from './mensagens';
import { useConversa } from './useConversa';

type Props = {
  vinculoId: string;
  meuId: string;
  /** Nome de quem está do outro lado. */
  nome: string;
  aoVoltar: () => void;
};

/** Conversa de texto de um vínculo (RN-35). Áudio chega na fase 5. */
export function TelaConversa({ vinculoId, meuId, nome, aoVoltar }: Props) {
  const { mensagens, erro, enviar } = useConversa(vinculoId, meuId);
  const { cor, fundo } = useCorDoModulo();
  const { multiplicador, nivel } = useTamanhoFonte();
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);
  const lista = useRef<ScrollViewInstance>(null);

  const mandar = async () => {
    if (!texto.trim() || enviando) return;
    setEnviando(true);
    const { erro: falha } = await enviar(texto);
    setEnviando(false);
    setErroEnvio(falha);
    if (!falha) setTexto('');
  };

  return (
    <SafeAreaView style={styles.area}>
      <KeyboardAvoidingView behavior="padding" style={styles.area}>
        <View style={styles.cabecalho}>
          <BotaoIcone Icone={ArrowLeft} rotulo="Voltar" onPress={aoVoltar} />
          <Texto
            variante="titulo"
            accessibilityRole="header"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
            style={styles.flex}
          >
            {nome}
          </Texto>
        </View>

        <ScrollView
          ref={lista}
          contentContainerStyle={styles.mensagens}
          onContentSizeChange={() => lista.current?.scrollToEnd({ animated: false })}
          keyboardShouldPersistTaps="handled"
        >
          <Aviso texto={erro} />
          {mensagens === null && !erro ? <Texto suave>Carregando...</Texto> : null}
          {mensagens?.length === 0 ? (
            <Texto suave style={styles.centro}>
              Nenhuma mensagem ainda. Escreva a primeira aqui embaixo.
            </Texto>
          ) : null}
          {mensagens?.map((m) => {
            const minha = m.autor_id === meuId;
            return (
              <View
                key={m.id}
                accessible
                accessibilityLabel={`${minha ? 'Você' : nome}${m.alerta ? ', alerta' : ''}: ${m.texto}. ${quandoFoi(m.criada_em)}${minha && m.lida_em ? ', lida' : ''}`}
                style={[
                  styles.balao,
                  minha ? [styles.minha, { backgroundColor: cor }] : [styles.dele, { backgroundColor: fundo }],
                  m.alerta && styles.alerta,
                ]}
              >
                {m.alerta ? (
                  <View style={styles.linhaAlerta}>
                    <BellRing size={18} color={minha ? cores.textoSobrePrimaria : cores.perigo} />
                    <Texto
                      variante="pequeno"
                      style={{ fontWeight: '700', color: minha ? cores.textoSobrePrimaria : cores.perigo }}
                    >
                      Alerta
                    </Texto>
                  </View>
                ) : null}
                <Texto style={minha ? { color: cores.textoSobrePrimaria } : undefined}>{m.texto}</Texto>
                <Texto
                  variante="pequeno"
                  style={[styles.hora, { color: minha ? cores.textoSobrePrimaria : cores.textoSuave }]}
                >
                  {quandoFoi(m.criada_em)}
                  {minha && m.lida_em ? ' · lida' : ''}
                </Texto>
              </View>
            );
          })}
        </ScrollView>

        <View style={styles.rodape}>
          <Aviso texto={erroEnvio} />
          <View style={styles.escrever}>
            <TextInput
              value={texto}
              onChangeText={setTexto}
              placeholder="Escreva a sua mensagem aqui"
              placeholderTextColor={cores.textoSuave}
              accessibilityLabel={`Mensagem para ${nome}`}
              multiline
              maxLength={LIMITE_TEXTO}
              maxFontSizeMultiplier={multiplicadorMaximoDoSistema(nivel)}
              style={[styles.campo, { fontSize: fonte.corpo * multiplicador }]}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Enviar mensagem"
              accessibilityState={{ disabled: !texto.trim() || enviando }}
              disabled={!texto.trim() || enviando}
              onPress={() => void mandar()}
              style={({ pressed }) => [
                styles.enviar,
                { backgroundColor: cor, opacity: !texto.trim() || enviando ? 0.4 : pressed ? 0.85 : 1 },
              ]}
            >
              <Send size={26} color={cores.textoSobrePrimaria} strokeWidth={2.4} />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  area: { flex: 1, backgroundColor: cores.fundo },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.medio,
    paddingHorizontal: espaco.grande,
    paddingVertical: espaco.medio,
    borderBottomWidth: 1,
    borderBottomColor: cores.bordaLeve,
  },
  flex: { flex: 1 },
  centro: { textAlign: 'center', marginTop: espaco.enorme },
  mensagens: { padding: espaco.medio, gap: espaco.pequeno, flexGrow: 1 },
  balao: { maxWidth: '85%', padding: espaco.medio, borderRadius: raio, gap: 2 },
  minha: { alignSelf: 'flex-end', borderBottomRightRadius: 6 },
  dele: { alignSelf: 'flex-start', borderBottomLeftRadius: 6 },
  alerta: { borderWidth: 2, borderColor: cores.perigo },
  linhaAlerta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  hora: { alignSelf: 'flex-end' },
  rodape: {
    padding: espaco.medio,
    gap: espaco.pequeno,
    borderTopWidth: 1,
    borderTopColor: cores.bordaLeve,
    backgroundColor: cores.superficie,
  },
  escrever: { flexDirection: 'row', alignItems: 'flex-end', gap: espaco.pequeno },
  campo: {
    flex: 1,
    minHeight: ALVO_MINIMO,
    maxHeight: 160,
    paddingHorizontal: espaco.medio,
    paddingVertical: espaco.pequeno + 4,
    borderWidth: 2,
    borderColor: cores.borda,
    borderRadius: raio,
    color: cores.texto,
    fontFamily: FAMILIA,
    backgroundColor: cores.superficie,
  },
  enviar: {
    width: ALVO_MINIMO,
    height: ALVO_MINIMO,
    borderRadius: ALVO_MINIMO / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
