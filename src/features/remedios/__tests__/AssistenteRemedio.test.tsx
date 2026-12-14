import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { AssistenteRemedio } from '@/features/remedios/AssistenteRemedio';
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
      <AssistenteRemedio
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

describe('AssistenteRemedio', () => {
  it('não segue sem o nome', async () => {
    await renderizar();
    await proximo();
    expect(screen.getByText('Escreva ou fale o nome do remédio para continuar.')).toBeOnTheScreen();
    expect(screen.getByText('Pergunta 1 de 8')).toBeOnTheScreen();
  });

  it('tocando: uma pergunta por tela até o resumo', async () => {
    const aoSalvar = await renderizar();
    await fireEvent.changeText(screen.getByLabelText('Nome do remédio'), 'Losartana');
    await proximo();
    expect(screen.getByText('Como é o remédio?')).toBeOnTheScreen();
    await proximo(); // comprimido
    await fireEvent.press(screen.getByLabelText('Mais')); // 1,5
    await proximo();
    await fireEvent.changeText(screen.getByLabelText('Miligramas (mg)'), '50');
    await proximo();
    await proximo(); // sem horário não segue
    expect(screen.getByText('Marque pelo menos um horário.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('De manhã (8h)'));
    await fireEvent.press(screen.getByText('À noite (20h)'));
    await proximo();
    await proximo(); // todos os dias
    await proximo(); // sempre
    await proximo(); // sem cuidado
    expect(screen.getByText('Confira antes de salvar')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Está certo, salvar o remédio' }));
    expect(aoSalvar).toHaveBeenCalledWith({
      nome: 'Losartana',
      tipo: 'comprimido',
      quantidade: 1.5,
      massa_mg: 50,
      instrucoes: null,
      horarios: ['08:00', '20:00'],
      dias_semana: [1, 2, 3, 4, 5, 6, 7],
      fim: null,
    });
  });

  it('falando o remédio inteiro: vai direto ao resumo', async () => {
    const aoSalvar = await renderizar();
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Falar o remédio inteiro' }));
    });
    await act(async () => {
      mockOuvintes.result?.forEach((f) =>
        f({ isFinal: true, results: [{ transcript: 'Dipirona 20 gotas às 8 e às 20 horas' }] }),
      );
    });
    expect(screen.getByText('Confira antes de salvar')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Está certo, salvar o remédio' }));
    expect(aoSalvar).toHaveBeenCalledWith(
      expect.objectContaining({ nome: 'Dipirona', tipo: 'gotas', quantidade: 20, horarios: ['08:00', '20:00'] }),
    );
  });

  it('falando: pergunta só o que faltou', async () => {
    const aoSalvar = await renderizar();
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Falar o remédio inteiro' }));
    });
    await act(async () => {
      mockOuvintes.result?.forEach((f) =>
        f({ isFinal: true, results: [{ transcript: 'Omeprazol em jejum às 7, por 10 dias' }] }),
      );
    });
    expect(screen.getByText('Pergunta 1 de 2')).toBeOnTheScreen();
    expect(screen.getByText('Como é o remédio?')).toBeOnTheScreen();
    await proximo();
    expect(screen.getByText('Quantos comprimidos de cada vez?')).toBeOnTheScreen();
    await proximo();
    expect(screen.getByText('Confira antes de salvar')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Está certo, salvar o remédio' }));
    expect(aoSalvar).toHaveBeenCalledWith({
      nome: 'Omeprazol',
      tipo: 'comprimido',
      quantidade: 1,
      massa_mg: null,
      instrucoes: 'Em jejum',
      horarios: ['07:00'],
      dias_semana: [1, 2, 3, 4, 5, 6, 7],
      fim: '2026-12-22',
    });
  });
});
