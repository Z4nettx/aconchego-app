import {
  BLOQUEIO_MS,
  MAX_ERROS,
  conferirPin,
  criarPin,
  deveBloquear,
  lerTrava,
} from '@/features/trava/trava';

const mockCofre = new Map<string, string>();

jest.mock('expo-secure-store', () => ({
  getItemAsync: async (chave: string) => mockCofre.get(chave) ?? null,
  setItemAsync: async (chave: string, valor: string) => void mockCofre.set(chave, valor),
  deleteItemAsync: async (chave: string) => void mockCofre.delete(chave),
}));
jest.mock('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  digestStringAsync: async (_algoritmo: string, texto: string) =>
    `hash(${[...texto].reverse().join('')})`,
  randomUUID: () => 'sal',
}));

beforeEach(() => mockCofre.clear());

describe('trava', () => {
  it('não grava o PIN em texto puro', async () => {
    await criarPin('u1', '123456');
    expect([...mockCofre.values()].join()).not.toContain('123456');
  });

  it('aceita o PIN certo e zera os erros', async () => {
    await criarPin('u1', '123456');
    expect(await conferirPin('u1', '000000', 0)).toEqual({ tipo: 'errado', restam: MAX_ERROS - 1 });
    expect(await conferirPin('u1', '123456', 0)).toEqual({ tipo: 'ok' });
    expect((await lerTrava('u1'))?.erros).toBe(0);
  });

  it('no quinto erro bloqueia por 15 minutos, mesmo com o PIN certo', async () => {
    await criarPin('u1', '123456');
    for (let i = 1; i < MAX_ERROS; i++) await conferirPin('u1', '000000', 1000);
    const bloqueio = { tipo: 'bloqueado', ate: 1000 + BLOQUEIO_MS };
    expect(await conferirPin('u1', '000000', 1000)).toEqual(bloqueio);
    expect(await conferirPin('u1', '123456', 2000)).toEqual(bloqueio);
    expect(await conferirPin('u1', '123456', 1000 + BLOQUEIO_MS)).toEqual({ tipo: 'ok' });
  });

  it('pede de novo só depois de 1 minuto fora', () => {
    expect(deveBloquear(100_000, 159_999)).toBe(false);
    expect(deveBloquear(100_000, 160_000)).toBe(true);
    expect(deveBloquear(200_000, 100_000)).toBe(true);
  });
});
