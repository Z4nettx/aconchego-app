import AsyncStorage from '@react-native-async-storage/async-storage';

/** Escopo dos rascunhos antes do login (RN-46). */
export const SEM_USUARIO = 'sem-usuario';

/** Mudar quando o formato de algum rascunho ficar incompatível: os antigos são descartados. */
export const VERSAO_RASCUNHO = 1;

type Gravado = { versao: number; salvoEm: string; valor: unknown };

/** Tudo o que pertence a uma conta usa este prefixo, para "Sair" apagar de uma vez. */
export function chaveDoUsuario(usuarioId: string, resto: string): string {
  return `@aconchego/${usuarioId}/${resto}`;
}

const chaveDoRascunho = (usuarioId: string, nome: string) =>
  chaveDoUsuario(usuarioId, `rascunho/${nome}`);

function avisar(acao: string, erro: unknown) {
  if (__DEV__) console.warn(`persistencia: falha ao ${acao}`, erro);
}

/** Devolve `null` quando não há rascunho, ou quando ele está corrompido ou é de outra versão. */
export async function lerRascunho<T>(usuarioId: string, nome: string): Promise<T | null> {
  try {
    const bruto = await AsyncStorage.getItem(chaveDoRascunho(usuarioId, nome));
    if (!bruto) return null;
    const gravado = JSON.parse(bruto) as Gravado | null;
    if (gravado?.versao !== VERSAO_RASCUNHO) return null;
    return (gravado.valor ?? null) as T | null;
  } catch (erro) {
    avisar('ler rascunho', erro);
    return null;
  }
}

export async function salvarRascunho(usuarioId: string, nome: string, valor: unknown) {
  const gravado: Gravado = { versao: VERSAO_RASCUNHO, salvoEm: new Date().toISOString(), valor };
  try {
    await AsyncStorage.setItem(chaveDoRascunho(usuarioId, nome), JSON.stringify(gravado));
  } catch (erro) {
    // Disco cheio, por exemplo: o app segue funcionando.
    avisar('salvar rascunho', erro);
  }
}

export async function limparRascunho(usuarioId: string, nome: string) {
  try {
    await AsyncStorage.removeItem(chaveDoRascunho(usuarioId, nome));
  } catch (erro) {
    avisar('limpar rascunho', erro);
  }
}

/** Para o "Sair" (RN-46): apaga rascunhos e cópias locais só desta conta. */
export async function limparDadosDoUsuario(usuarioId: string) {
  const prefixo = chaveDoUsuario(usuarioId, '');
  const chaves = (await AsyncStorage.getAllKeys()).filter((chave) => chave.startsWith(prefixo));
  await AsyncStorage.multiRemove(chaves);
}
