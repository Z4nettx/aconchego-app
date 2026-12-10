import { render, screen, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Text } from 'react-native';

import Entrada from '@/app/index';
import { SessaoProvider } from '@/features/sessao/SessaoProvider';

const mockSessao: { atual: { user: { id: string } } | null } = { atual: null };
const mockPerfil: { resposta: () => Promise<{ data: unknown; error: unknown }> } = {
  resposta: async () => ({ data: null, error: null }),
};

jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      onAuthStateChange: (ouvir: (evento: string, sessao: unknown) => void) => {
        ouvir('INITIAL_SESSION', mockSessao.atual);
        return { data: { subscription: { unsubscribe: () => {} } } };
      },
    },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: () => mockPerfil.resposta() }) }) }),
  },
}));

jest.mock('expo-router', () => ({
  Redirect: ({ href }: { href: string }) => {
    const { Text: Rotulo } = jest.requireActual('react-native');
    return <Rotulo>{`ir:${href}`}</Rotulo>;
  },
}));

const abrir = () =>
  render(
    <SessaoProvider>
      <Entrada />
      <Text>fim</Text>
    </SessaoProvider>,
  );

const comPerfil = (papel: 'idoso' | 'responsavel') => async () => ({
  data: { id: 'u1', papel, nome: 'Teste' },
  error: null,
});

const semRede = async () => ({ data: null, error: { message: 'Network request failed' } });

beforeEach(async () => {
  await AsyncStorage.clear();
  mockSessao.atual = { user: { id: 'u1' } };
});

describe('redirecionamento', () => {
  it('sem sessão vai para boas-vindas', async () => {
    mockSessao.atual = null;
    await abrir();
    expect(await screen.findByText('ir:/(auth)/boas-vindas')).toBeTruthy();
  });

  it('com sessão e sem perfil vai para o cadastro', async () => {
    mockPerfil.resposta = async () => ({ data: null, error: null });
    await abrir();
    expect(await screen.findByText('ir:/(auth)/cadastro')).toBeTruthy();
  });

  it('idoso vai para a área do idoso', async () => {
    mockPerfil.resposta = comPerfil('idoso');
    await abrir();
    expect(await screen.findByText('ir:/(idoso)/inicio')).toBeTruthy();
  });

  it('responsável vai para a área do responsável', async () => {
    mockPerfil.resposta = comPerfil('responsavel');
    await abrir();
    expect(await screen.findByText('ir:/(responsavel)/idosos')).toBeTruthy();
  });

  it('sem internet usa o perfil salvo no aparelho', async () => {
    await AsyncStorage.setItem(
      '@aconchego/u1/perfil',
      JSON.stringify({ id: 'u1', papel: 'idoso', nome: 'Teste' }),
    );
    mockPerfil.resposta = semRede;
    await abrir();
    expect(await screen.findByText('ir:/(idoso)/inicio')).toBeTruthy();
  });

  it('sem internet e sem cópia salva não manda ninguém para o cadastro', async () => {
    mockPerfil.resposta = semRede;
    await abrir();
    await screen.findByText('fim');
    await waitFor(() => expect(screen.queryByText(/^ir:/)).toBeNull());
  });
});
