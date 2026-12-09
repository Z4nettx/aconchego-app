import { CryptoDigestAlgorithm, digestStringAsync, randomUUID } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

/** RN-63: voltar ao app antes disso não pede digital nem PIN de novo. */
export const TOLERANCIA_MS = 60_000;
/** RN-64: 5 erros seguidos, de PIN ou de senha, bloqueiam por 15 minutos. */
export const MAX_ERROS = 5;
export const BLOQUEIO_MS = 15 * 60_000;
export const TAMANHO_PIN = 6;

export type Registro = {
  sal: string;
  hash: string;
  erros: number;
  bloqueadoAte: number | null;
};

// Cópia local do PIN de entrada, para abrir o app sem internet. Quem manda é o banco.
// O SecureStore só aceita letras, números, ponto, hífen e sublinhado na chave.
const chavePin = (usuarioId: string) => `aconchego.pin.${usuarioId}`;

// Poucos números não se protegem sozinhos com hash: a proteção de verdade é o
// SecureStore (cifrado pelo Keystore do Android) e o limite de tentativas.
const embaralhar = (pin: string, sal: string) =>
  digestStringAsync(CryptoDigestAlgorithm.SHA256, `${sal}:${pin}`);

const salvar = (usuarioId: string, registro: Registro) =>
  SecureStore.setItemAsync(chavePin(usuarioId), JSON.stringify(registro));

/** `null` se ainda não há PIN. Falha de leitura lança: não pode virar "sem trava". */
export async function lerTrava(usuarioId: string): Promise<Registro | null> {
  const bruto = await SecureStore.getItemAsync(chavePin(usuarioId));
  return bruto ? (JSON.parse(bruto) as Registro) : null;
}

/** Guarda (ou renova) a cópia local depois que o banco aceitou o PIN. */
export async function criarPin(usuarioId: string, pin: string) {
  const sal = randomUUID();
  const hash = await embaralhar(pin, sal);
  await salvar(usuarioId, { sal, hash, erros: 0, bloqueadoAte: null });
}

export const apagarPin = (usuarioId: string) => SecureStore.deleteItemAsync(chavePin(usuarioId));

/** Instante em que o bloqueio acaba, ou `null` se não há bloqueio valendo. */
export async function bloqueadoAte(usuarioId: string, agora = Date.now()): Promise<number | null> {
  const ate = (await lerTrava(usuarioId))?.bloqueadoAte ?? null;
  return ate !== null && agora < ate ? ate : null;
}

export type Falha = { tipo: 'errado'; restam: number } | { tipo: 'bloqueado'; ate: number };

/** Gravado no aparelho: fechar o app não zera a contagem. */
export async function registrarErro(usuarioId: string, agora = Date.now()): Promise<Falha> {
  const registro = await lerTrava(usuarioId);
  if (!registro) return { tipo: 'errado', restam: MAX_ERROS };

  const erros = registro.erros + 1;
  if (erros >= MAX_ERROS) {
    const ate = agora + BLOQUEIO_MS;
    await salvar(usuarioId, { ...registro, erros: 0, bloqueadoAte: ate });
    return { tipo: 'bloqueado', ate };
  }
  await salvar(usuarioId, { ...registro, erros, bloqueadoAte: null });
  return { tipo: 'errado', restam: MAX_ERROS - erros };
}

export async function zerarErros(usuarioId: string) {
  const registro = await lerTrava(usuarioId);
  if (registro) await salvar(usuarioId, { ...registro, erros: 0, bloqueadoAte: null });
}

export async function conferirPin(
  usuarioId: string,
  pin: string,
  agora = Date.now(),
): Promise<{ tipo: 'ok' } | Falha> {
  const registro = await lerTrava(usuarioId);
  const ate = await bloqueadoAte(usuarioId, agora);
  if (ate !== null) return { tipo: 'bloqueado', ate };

  if (registro && (await embaralhar(pin, registro.sal)) === registro.hash) {
    await zerarErros(usuarioId);
    return { tipo: 'ok' };
  }
  return registrarErro(usuarioId, agora);
}

export function deveBloquear(saiuEm: number, agora: number): boolean {
  const fora = agora - saiuEm;
  // Relógio voltado para trás também bloqueia.
  return fora < 0 || fora >= TOLERANCIA_MS;
}
