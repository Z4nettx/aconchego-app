import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, screen, waitFor } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { Texto } from '@/components/Texto';
import { TamanhoFonteProvider, useTamanhoFonte } from '@/features/preferencias/TamanhoFonteContext';
import {
  CHAVE_TAMANHO_FONTE,
  MULTIPLICADOR_TOTAL_MAXIMO,
  NIVEIS_FONTE,
  ehNivelFonte,
  multiplicadorMaximoDoSistema,
} from '@/features/preferencias/tamanhoFonte';
import { fonte } from '@/theme/tokens';

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('multiplicadorMaximoDoSistema', () => {
  it.each(NIVEIS_FONTE.map((nivel) => [nivel] as const))(
    'o total com o nível "%s" nunca passa de 2.4',
    (nivel) => {
      const nivelNumerico = { normal: 1, grande: 1.2, 'muito-grande': 1.4 }[nivel];
      const total = nivelNumerico * multiplicadorMaximoDoSistema(nivel);
      expect(total).toBeCloseTo(MULTIPLICADOR_TOTAL_MAXIMO, 10);
    },
  );
});

describe('ehNivelFonte', () => {
  it('aceita os três níveis e rejeita o resto', () => {
    expect(ehNivelFonte('grande')).toBe(true);
    expect(ehNivelFonte('gigante')).toBe(false);
    expect(ehNivelFonte(null)).toBe(false);
    expect(ehNivelFonte(1.2)).toBe(false);
  });
});

function Sonda() {
  const { nivel, definirNivel } = useTamanhoFonte();
  return (
    <>
      <Texto testID="corpo">nível {nivel}</Texto>
      <Texto testID="titulo" variante="titulo">
        Título
      </Texto>
      <Texto testID="define" onPress={() => definirNivel('muito-grande')}>
        aumentar
      </Texto>
    </>
  );
}

function tamanhoDe(id: string) {
  return StyleSheet.flatten(screen.getByTestId(id).props.style).fontSize;
}

describe('TamanhoFonteProvider e Texto', () => {
  it('começa no tamanho normal: corpo 20 e título 28 (RNF-01)', async () => {
    await render(
      <TamanhoFonteProvider>
        <Sonda />
      </TamanhoFonteProvider>,
    );

    expect(tamanhoDe('corpo')).toBe(fonte.corpo);
    expect(tamanhoDe('titulo')).toBe(fonte.titulo);
  });

  it('muda o tamanho do texto e salva a escolha', async () => {
    await render(
      <TamanhoFonteProvider>
        <Sonda />
      </TamanhoFonteProvider>,
    );

    await act(async () => {
      screen.getByTestId('define').props.onPress();
    });

    expect(tamanhoDe('corpo')).toBeCloseTo(fonte.corpo * 1.4, 5);
    expect(await AsyncStorage.getItem(CHAVE_TAMANHO_FONTE)).toBe('muito-grande');
  });

  it('lê a escolha salva ao abrir o app', async () => {
    await AsyncStorage.setItem(CHAVE_TAMANHO_FONTE, 'grande');

    await render(
      <TamanhoFonteProvider>
        <Sonda />
      </TamanhoFonteProvider>,
    );

    await waitFor(() => expect(tamanhoDe('corpo')).toBeCloseTo(fonte.corpo * 1.2, 5));
  });

  it('valor salvo inválido volta para normal', async () => {
    await AsyncStorage.setItem(CHAVE_TAMANHO_FONTE, 'enorme');

    await render(
      <TamanhoFonteProvider>
        <Sonda />
      </TamanhoFonteProvider>,
    );

    expect(tamanhoDe('corpo')).toBe(fonte.corpo);
  });

  it('título tem papel de cabeçalho para leitores de tela', async () => {
    await render(
      <TamanhoFonteProvider>
        <Sonda />
      </TamanhoFonteProvider>,
    );

    expect(screen.getByRole('header', { name: 'Título' })).toBeOnTheScreen();
  });
});
