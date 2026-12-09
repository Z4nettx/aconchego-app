import AsyncStorage from '@react-native-async-storage/async-storage';
import { render, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Text } from 'react-native';

import { NOME_ULTIMA_ROTA, RetomadaProvider } from '@/features/rascunho/RetomadaProvider';
import { lerRascunho, salvarRascunho } from '@/lib/persistencia';

const mockRota = { caminho: '/boas-vindas', segmentos: ['(auth)', 'boas-vindas'] };

jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  usePathname: () => mockRota.caminho,
  useSegments: () => mockRota.segmentos,
  useGlobalSearchParams: () => ({}),
}));
jest.mock('@/features/sessao/SessaoProvider', () => ({ useSessao: () => ({ sessao: null }) }));
jest.mock('@/features/sessao/useDestino', () => ({
  useDestino: () => ({ grupo: 'auth', rota: '/(auth)/boas-vindas' }),
}));

const app = () => (
  <RetomadaProvider>
    <Text>app</Text>
  </RetomadaProvider>
);
const ultima = () => lerRascunho<{ caminho: string }>('sem-usuario', NOME_ULTIMA_ROTA);
const salvar = (caminho: string) =>
  salvarRascunho('sem-usuario', NOME_ULTIMA_ROTA, { caminho, grupo: 'auth', parametros: {} });

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.mocked(router.push).mockClear();
  Object.assign(mockRota, { caminho: '/boas-vindas', segmentos: ['(auth)', 'boas-vindas'] });
});

describe('RetomadaProvider', () => {
  it('reabre a última tela uma única vez', async () => {
    await salvar('/cadastro');
    const { rerender } = await render(app());
    await waitFor(() => expect(router.push).toHaveBeenCalledWith({ pathname: '/cadastro', params: {} }));
    await rerender(app());
    expect(router.push).toHaveBeenCalledTimes(1);
  });

  it('grava a tela em que a pessoa entra', async () => {
    const { rerender } = await render(app());
    await waitFor(async () => expect((await ultima())?.caminho).toBe('/boas-vindas'));
    Object.assign(mockRota, { caminho: '/cadastro', segmentos: ['(auth)', 'cadastro'] });
    await rerender(app());
    await waitFor(async () => expect((await ultima())?.caminho).toBe('/cadastro'));
    expect(router.push).not.toHaveBeenCalled();
  });
});
