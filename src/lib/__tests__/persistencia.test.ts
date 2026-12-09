import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  chaveDoUsuario,
  lerRascunho,
  limparDadosDoUsuario,
  limparRascunho,
  salvarRascunho,
} from '@/lib/persistencia';

beforeEach(() => AsyncStorage.clear());

describe('persistencia', () => {
  it('grava, lê e limpa', async () => {
    await salvarRascunho('u1', 'remedio', { nome: 'Losartana' });
    expect(await lerRascunho('u1', 'remedio')).toEqual({ nome: 'Losartana' });
    await limparRascunho('u1', 'remedio');
    expect(await lerRascunho('u1', 'remedio')).toBeNull();
  });

  it('separa por usuário', async () => {
    await salvarRascunho('u1', 'remedio', { nome: 'A' });
    expect(await lerRascunho('u2', 'remedio')).toBeNull();
  });

  it.each([
    ['versão antiga', JSON.stringify({ versao: 0, salvoEm: '', valor: { nome: 'A' } })],
    ['JSON inválido', '{nome:'],
    ['null', 'null'],
  ])('descarta rascunho com %s', async (_caso, bruto) => {
    await AsyncStorage.setItem(chaveDoUsuario('u1', 'rascunho/x'), bruto);
    expect(await lerRascunho('u1', 'x')).toBeNull();
  });

  it('limparDadosDoUsuario apaga só as chaves daquele usuário', async () => {
    await salvarRascunho('u1', 'a', {});
    await AsyncStorage.setItem(chaveDoUsuario('u1', 'perfil'), '{}');
    await salvarRascunho('u10', 'a', {});
    await AsyncStorage.setItem('@aconchego/tamanho-fonte', 'grande');

    await limparDadosDoUsuario('u1');

    expect([...(await AsyncStorage.getAllKeys())].sort()).toEqual(
      ['@aconchego/tamanho-fonte', chaveDoUsuario('u10', 'rascunho/a')].sort(),
    );
  });
});
