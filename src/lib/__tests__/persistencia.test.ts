import AsyncStorage from '@react-native-async-storage/async-storage';

import { chaveDoUsuario, lerLocal, limparDadosDoUsuario, salvarLocal } from '@/lib/persistencia';

beforeEach(() => AsyncStorage.clear());

describe('persistencia', () => {
  it('grava e lê', async () => {
    await salvarLocal('u1', 'numero', '123456');
    expect(await lerLocal('u1', 'numero')).toBe('123456');
  });

  it('separa por usuário', async () => {
    await salvarLocal('u1', 'numero', '123456');
    expect(await lerLocal('u2', 'numero')).toBeNull();
  });

  it.each([
    ['versão antiga', JSON.stringify({ versao: 0, salvoEm: '', valor: 'A' })],
    ['JSON inválido', '{nome:'],
    ['null', 'null'],
  ])('descarta dado com %s', async (_caso, bruto) => {
    await AsyncStorage.setItem(chaveDoUsuario('u1', 'dados/x'), bruto);
    expect(await lerLocal('u1', 'x')).toBeNull();
  });

  it('limparDadosDoUsuario apaga só as chaves daquele usuário', async () => {
    await salvarLocal('u1', 'a', {});
    await AsyncStorage.setItem(chaveDoUsuario('u1', 'perfil'), '{}');
    await salvarLocal('u10', 'a', {});
    await AsyncStorage.setItem('@aconchego/tamanho-fonte', 'grande');

    await limparDadosDoUsuario('u1');

    expect([...(await AsyncStorage.getAllKeys())].sort()).toEqual(
      ['@aconchego/tamanho-fonte', chaveDoUsuario('u10', 'dados/a')].sort(),
    );
  });
});
