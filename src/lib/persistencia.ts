import AsyncStorage from '@react-native-async-storage/async-storage';

// Cópias locais de dados do servidor (número de vínculo, avisos, perfil), para mostrar
// sem internet. Não guarda rascunho nem senha (RN-44, RN-45).

/** Mudar quando o formato de algum dado ficar incompatível: os antigos são descartados. */
export const VERSAO_LOCAL = 1;

type Gravado = { versao: number; salvoEm: string; valor: unknown };

/** Tudo o que pertence a uma conta usa este prefixo, para ser apagado de uma vez. */
export function chaveDoUsuario(usuarioId: string, resto: string): string {
  return `@aconchego/${usuarioId}/${resto}`;
}

const chaveDoDado = (usuarioId: string, nome: string) => chaveDoUsuario(usuarioId, `dados/${nome}`);

function avisar(acao: string, erro: unknown) {
  if (__DEV__) console.warn(`persistencia: falha ao ${acao}`, erro);
}

/** Devolve `null` quando não há dado, ou quando ele está corrompido ou é de outra versão. */
export async function lerLocal<T>(usuarioId: string, nome: string): Promise<T | null> {
  try {
    const bruto = await AsyncStorage.getItem(chaveDoDado(usuarioId, nome));
    if (!bruto) return null;
    const gravado = JSON.parse(bruto) as Gravado | null;
    if (gravado?.versao !== VERSAO_LOCAL) return null;
    return (gravado.valor ?? null) as T | null;
  } catch (erro) {
    avisar('ler', erro);
    return null;
  }
}

export async function salvarLocal(usuarioId: string, nome: string, valor: unknown) {
  const gravado: Gravado = { versao: VERSAO_LOCAL, salvoEm: new Date().toISOString(), valor };
  try {
    await AsyncStorage.setItem(chaveDoDado(usuarioId, nome), JSON.stringify(gravado));
  } catch (erro) {
    // Disco cheio, por exemplo: o app segue funcionando.
    avisar('salvar', erro);
  }
}

/** RN-46 e RN-66: ao tirar a conta do celular, apaga só os dados locais dela. */
export async function limparDadosDoUsuario(usuarioId: string) {
  const prefixo = chaveDoUsuario(usuarioId, '');
  const chaves = (await AsyncStorage.getAllKeys()).filter((chave) => chave.startsWith(prefixo));
  await AsyncStorage.multiRemove(chaves);
}
