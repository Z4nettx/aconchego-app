import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, screen, waitFor } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { Texto } from '@/components/Texto';
import { TamanhoFonteProvider, useTamanhoFonte } from '@/features/preferencias/TamanhoFonteContext';
import {
  CHAVE_TAMANHO_FONTE,
  ESCALAS,
  lerNivelSalvo,
  MULTIPLICADOR_TOTAL_MAXIMO,
  multiplicadorMaximoDoSistema,
} from '@/features/preferencias/tamanhoFonte';
import { fonte } from '@/theme/tokens';

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('multiplicadorMaximoDoSistema', () => {
  it.each(ESCALAS.map((_, nivel) => [nivel]))('no nível %s o total nunca passa de 2.4', (nivel) => {
    expect(ESCALAS[nivel] * multiplicadorMaximoDoSistema(nivel)).toBeCloseTo(MULTIPLICADOR_TOTAL_MAXIMO, 10);
  });
});

describe('lerNivelSalvo', () => {
  it('lê o índice salvo e converte os nomes antigos', () => {
    expect(lerNivelSalvo('3')).toBe(3);
    expect(lerNivelSalvo('grande')).toBe(3);
    expect(lerNivelSalvo('muito-grande')).toBe(5);
  });

  it.each([[null], ['9'], ['-1'], ['1.5'], ['enorme']])('valor %s cai no padrão', (valor) => {
    expect(lerNivelSalvo(valor)).toBe(1);
  });
});

function Sonda() {
  const { aumentar, diminuir, podeDiminuir } = useTamanhoFonte();
  return (
    <>
      <Texto testID="corpo">corpo</Texto>
      <Texto testID="titulo" variante="titulo">
        Título
      </Texto>
      <Texto testID="mais" onPress={aumentar}>
        mais
      </Texto>
      <Texto testID="menos" onPress={diminuir}>
        {podeDiminuir ? 'menos' : 'no mínimo'}
      </Texto>
    </>
  );
}

const tamanhoDe = (id: string) => StyleSheet.flatten(screen.getByTestId(id).props.style).fontSize;

const montar = () =>
  render(
    <TamanhoFonteProvider>
      <Sonda />
    </TamanhoFonteProvider>,
  );

describe('TamanhoFonteProvider e Texto', () => {
  it('começa no tamanho padrão: corpo 18 e título 26 (RNF-01)', async () => {
    await montar();
    expect(tamanhoDe('corpo')).toBe(fonte.corpo);
    expect(tamanhoDe('titulo')).toBe(fonte.titulo);
  });

  it('aumenta um degrau e salva a escolha', async () => {
    await montar();
    await act(async () => screen.getByTestId('mais').props.onPress());
    expect(tamanhoDe('corpo')).toBeCloseTo(fonte.corpo * 1.1, 5);
    expect(await AsyncStorage.getItem(CHAVE_TAMANHO_FONTE)).toBe('2');
  });

  it('não desce abaixo do mínimo', async () => {
    await montar();
    await act(async () => screen.getByTestId('menos').props.onPress());
    await act(async () => screen.getByTestId('menos').props.onPress());
    expect(tamanhoDe('corpo')).toBeCloseTo(fonte.corpo * 0.9, 5);
    expect(screen.getByText('no mínimo')).toBeOnTheScreen();
  });

  it('lê a escolha salva ao abrir o app', async () => {
    await AsyncStorage.setItem(CHAVE_TAMANHO_FONTE, 'grande');
    await montar();
    await waitFor(() => expect(tamanhoDe('corpo')).toBeCloseTo(fonte.corpo * 1.2, 5));
  });

  it('título tem papel de cabeçalho para leitores de tela', async () => {
    await montar();
    expect(screen.getByRole('header', { name: 'Título' })).toBeOnTheScreen();
  });
});
