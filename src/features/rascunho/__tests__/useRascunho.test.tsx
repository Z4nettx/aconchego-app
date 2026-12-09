import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import { ATRASO_GRAVACAO_MS, useRascunho } from '@/features/rascunho/useRascunho';
import { chaveDoUsuario, salvarRascunho } from '@/lib/persistencia';

const mockSessao: { atual: { user: { id: string } } | null } = { atual: null };

jest.mock('@/features/sessao/SessaoProvider', () => ({
  useSessao: () => ({ sessao: mockSessao.atual }),
}));

const CHAVE = chaveDoUsuario('u1', 'rascunho/cadastro');
const VAZIO = { nome: '', senha: '' };

let mudarSituacao: (situacao: AppStateStatus) => void;

const montar = () => renderHook(() => useRascunho('cadastro', VAZIO, { excluir: ['senha'] }));
const bruto = () => AsyncStorage.getItem(CHAVE);
const passar = (ms: number) => act(async () => void jest.advanceTimersByTime(ms));

beforeEach(async () => {
  jest.useFakeTimers();
  await AsyncStorage.clear();
  mockSessao.atual = { user: { id: 'u1' } };
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_tipo, ouvir) => {
    mudarSituacao = ouvir as (situacao: AppStateStatus) => void;
    return { remove: () => {} } as ReturnType<typeof AppState.addEventListener>;
  });
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('useRascunho', () => {
  it('grava 300 ms depois da última alteração, sem a senha', async () => {
    const { result } = await montar();
    await act(async () => result.current[1]({ nome: 'Maria', senha: 'segredo123' }));

    await passar(ATRASO_GRAVACAO_MS - 1);
    expect(await bruto()).toBeNull();

    await passar(1);
    expect(await bruto()).toContain('Maria');
    expect(await bruto()).not.toContain('segredo123');
  });

  it.each(['background', 'inactive'] as const)('grava na hora ao ir para %s', async (situacao) => {
    const { result } = await montar();
    await act(async () => result.current[1]({ nome: 'Maria', senha: '' }));
    await act(async () => mudarSituacao(situacao));
    expect(await bruto()).toContain('Maria');
  });

  it('grava o que faltava ao sair da tela', async () => {
    const { result, unmount } = await montar();
    await act(async () => result.current[1]({ nome: 'Maria', senha: '' }));
    await unmount();
    expect(await bruto()).toContain('Maria');
  });

  it('restaura o salvo e deixa o campo excluído no valor inicial', async () => {
    await salvarRascunho('u1', 'cadastro', { nome: 'Maria', senha: 'nao-devia-voltar' });
    const { result } = await montar();
    await waitFor(() => expect(result.current[3]).toBe(true));
    expect(result.current[0]).toEqual({ nome: 'Maria', senha: '' });
  });

  it('limpar apaga o rascunho e não grava de novo', async () => {
    const { result, unmount } = await montar();
    await act(async () => result.current[1]({ nome: 'Maria', senha: '' }));
    await passar(ATRASO_GRAVACAO_MS);
    await act(async () => result.current[1]({ nome: 'Maria S', senha: '' }));
    await act(async () => result.current[2]());
    await passar(ATRASO_GRAVACAO_MS);
    await unmount();
    expect(await bruto()).toBeNull();
    expect(result.current[3]).toBe(false);
  });

  it('não mostra o rascunho de outra conta', async () => {
    await salvarRascunho('u1', 'cadastro', { nome: 'Maria' });
    mockSessao.atual = { user: { id: 'u2' } };
    const { result } = await montar();
    await passar(ATRASO_GRAVACAO_MS);
    expect(result.current[0]).toEqual(VAZIO);
    expect(result.current[3]).toBe(false);
  });
});
