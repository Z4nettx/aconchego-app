import { act, render, screen } from '@testing-library/react-native';
import { AppState, Text, type AppStateStatus } from 'react-native';

import { TamanhoFonteProvider } from '@/features/preferencias/TamanhoFonteContext';
import { TravaProvider } from '@/features/trava/TravaProvider';

const mockTrava = { registro: {} as object | null };

jest.mock('@/features/trava/trava', () => ({
  ...jest.requireActual('@/features/trava/trava'),
  lerTrava: async () => mockTrava.registro,
}));
jest.mock('@/features/trava/biometria', () => ({}));
jest.mock('@/features/trava/pinEntrada', () => ({
  temPinEntrada: async () => mockTrava.registro !== null,
}));
jest.mock('@/features/sessao/entradaRecente', () => ({ consumirEntradaRecente: () => false }));
jest.mock('expo-secure-store', () => ({}));
jest.mock('expo-crypto', () => ({}));
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/features/sessao/SessaoProvider', () => {
  const sessao = { user: { id: 'u1' } };
  return { useSessao: () => ({ sessao }) };
});
jest.mock('@/features/sessao/useDestino', () => ({ useDestino: () => ({ grupo: 'idoso' }) }));
jest.mock('@/features/trava/TelaBloqueio', () => ({
  TelaBloqueio: () => {
    const { Text: T } = jest.requireActual('react-native');
    return <T>bloqueado</T>;
  },
}));
jest.mock('@/features/trava/TelaCriarPin', () => ({
  TelaCriarPin: ({ aoTerminar }: { aoTerminar: () => void }) => {
    mockLiberar = aoTerminar;
    const { Text: T } = jest.requireActual('react-native');
    return <T>criar pin</T>;
  },
}));

let mudar: (estado: AppStateStatus) => void;
let mockLiberar: () => void;
let agora = 1_000_000;

const abrir = async () => {
  await render(
    <TamanhoFonteProvider>
      <TravaProvider>
        <Text>app</Text>
      </TravaProvider>
    </TamanhoFonteProvider>,
  );
  await act(async () => {});
};
const ir = (estado: AppStateStatus) => act(async () => mudar(estado));

beforeEach(() => {
  mockTrava.registro = {};
  agora = 1_000_000;
  jest.spyOn(Date, 'now').mockImplementation(() => agora);
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_tipo, ouvir) => {
    mudar = ouvir as (estado: AppStateStatus) => void;
    return { remove: () => {} } as ReturnType<typeof AppState.addEventListener>;
  });
});
afterEach(() => jest.restoreAllMocks());

describe('TravaProvider', () => {
  it('pede para criar o PIN quando não há um', async () => {
    mockTrava.registro = null;
    await abrir();
    expect(screen.getByText('criar pin')).toBeTruthy();
  });

  it('sempre bloqueia na abertura', async () => {
    await abrir();
    expect(screen.getByText('bloqueado')).toBeTruthy();
  });

  it('bloqueia ao voltar depois de 1 minuto, e não antes', async () => {
    mockTrava.registro = null;
    await abrir();
    // Terminar de criar o PIN libera o app.
    await act(async () => mockLiberar());

    await ir('background');
    agora += 59_000;
    await ir('active');
    expect(screen.queryByText('bloqueado')).toBeNull();

    await ir('background');
    agora += 60_000;
    await ir('active');
    expect(screen.getByText('bloqueado')).toBeTruthy();
  });
});
