import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { AssistenteConta } from '@/features/contas/AssistenteConta';
import { TamanhoFonteProvider } from '@/features/preferencias/TamanhoFonteContext';

const mockOuvintes: Record<string, ((evento: unknown) => void)[]> = {};

jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);
jest.mock('expo-speech', () => ({ speak: jest.fn(), stop: jest.fn(() => Promise.resolve()) }));
jest.mock('expo-speech-recognition', () => ({
  ExpoSpeechRecognitionModule: {
    requestPermissionsAsync: jest.fn(() => Promise.resolve({ granted: true })),
    start: jest.fn(() => mockOuvintes.start?.forEach((f) => f({}))),
    stop: jest.fn(),
    abort: jest.fn(),
  },
  useSpeechRecognitionEvent: (nome: string, ouvinte: (evento: unknown) => void) => {
    mockOuvintes[nome] = [ouvinte];
  },
}));

async function renderizar() {
  const aoSalvar = jest.fn();
  await render(
    <TamanhoFonteProvider>
      <AssistenteConta
        hoje="2026-12-13"
        enviando={false}
        erro={null}
        aoSalvar={aoSalvar}
        aoSair={jest.fn()}
        aoPreferirFormulario={jest.fn()}
      />
    </TamanhoFonteProvider>,
  );
  return aoSalvar;
}

const proximo = () => fireEvent.press(screen.getByRole('button', { name: /^Próximo(: conferir tudo)?$/ }));

describe('AssistenteConta', () => {
  it('falando a frase inteira, só falta conferir', async () => {
    const aoSalvar = await renderizar();
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Falar a conta' }));
    });
    await act(async () => {
      mockOuvintes.result?.forEach((f) =>
        f({ isFinal: true, results: [{ transcript: 'Conta de luz, 150 reais e 75 centavos, vence dia 20' }] }),
      );
    });
    for (let i = 0; i < 5; i++) await proximo();
    expect(screen.getByText('Confira antes de salvar')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Está certo, salvar a conta' }));
    expect(aoSalvar).toHaveBeenCalledWith({
      descricao: 'Conta de luz',
      categoria: 'luz',
      centavos: 15075,
      vencimento: '2026-12-20',
      recorrente: true,
    });
  });

  it('não segue sem valor', async () => {
    await renderizar();
    await fireEvent.changeText(screen.getByLabelText('Nome da conta'), 'Aluguel');
    await proximo();
    await proximo();
    await proximo();
    expect(screen.getByText('Escreva ou fale o valor, como 150,75.')).toBeOnTheScreen();
  });
});
