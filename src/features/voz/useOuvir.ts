import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import * as Speech from 'expo-speech';
import { useCallback, useId, useState } from 'react';

/** Só um botão de falar escuta por vez: os eventos do reconhecimento são do app inteiro. */
let dono: string | null = null;

export type EstadoVoz = 'parado' | 'ouvindo';

const ERROS: Record<string, string> = {
  'no-speech': 'Não ouvi nada. Toque de novo e fale perto do celular.',
  'speech-timeout': 'Não ouvi nada. Toque de novo e fale perto do celular.',
  'not-allowed': 'O Aconchego não tem permissão para usar o microfone. Libere nas configurações do celular.',
  network: 'Sem internet, não consegui entender. Tente de novo ou responda tocando.',
  'service-not-allowed': 'Este celular não tem o reconhecimento de voz do Google. Responda tocando.',
  'language-not-supported': 'O reconhecimento de voz não está em português neste celular.',
  busy: 'O microfone está ocupado. Espere um pouco e tente de novo.',
};

/**
 * Reconhecimento de voz do próprio celular, em português. `aoOuvir` recebe o texto final
 * de cada fala. Antes de ouvir, o app para de falar, para não ouvir a si mesmo.
 */
export function useOuvir(aoOuvir: (texto: string) => void) {
  const id = useId();
  const [estado, setEstado] = useState<EstadoVoz>('parado');
  const [erro, setErro] = useState<string | null>(null);

  useSpeechRecognitionEvent('start', () => {
    if (dono === id) setEstado('ouvindo');
  });
  useSpeechRecognitionEvent('end', () => {
    if (dono !== id) return;
    setEstado('parado');
    dono = null;
  });
  useSpeechRecognitionEvent('result', (evento) => {
    if (dono !== id || !evento.isFinal) return;
    const texto = evento.results[0]?.transcript?.trim();
    if (texto) aoOuvir(texto);
  });
  useSpeechRecognitionEvent('error', (evento) => {
    if (dono !== id || evento.error === 'aborted') return;
    setErro(ERROS[evento.error] ?? 'Não consegui ouvir. Toque e fale de novo.');
    setEstado('parado');
    dono = null;
  });

  const ouvir = useCallback(async () => {
    setErro(null);
    await Speech.stop();
    const permissao = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!permissao.granted) {
      setErro(ERROS['not-allowed']);
      return;
    }
    if (dono) ExpoSpeechRecognitionModule.abort();
    dono = id;
    setEstado('ouvindo');
    ExpoSpeechRecognitionModule.start({
      lang: 'pt-BR',
      interimResults: false,
      continuous: false,
      maxAlternatives: 1,
      // Recomendado pelo Google para respostas curtas, como "um" ou "sim".
      androidIntentOptions: { EXTRA_LANGUAGE_MODEL: 'web_search' },
    });
  }, [id]);

  const parar = useCallback(() => {
    if (dono === id) ExpoSpeechRecognitionModule.stop();
  }, [id]);

  return { estado, erro, ouvir, parar };
}

/** Lê o texto em voz alta, devagar, em português. */
export function falar(texto: string) {
  void Speech.stop().then(() => Speech.speak(texto, { language: 'pt-BR', rate: 0.9 }));
}

export const pararDeFalar = () => void Speech.stop();
