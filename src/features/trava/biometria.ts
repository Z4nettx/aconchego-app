import { getRandomBytes } from 'expo-crypto';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

// A digital não é só um "sim ou não" do Android: ela libera a leitura de um segredo
// guardado no Keystore. O Android invalida a chave quando uma digital nova é
// cadastrada, então quem souber a senha do celular não entra com a própria digital.
const chave = (usuarioId: string) => `aconchego.digital.${usuarioId}`;
const OPCOES = { requireAuthentication: true };
// Marca separada: sem ela não dá para saber se a digital nunca foi ligada ou se foi
// invalidada por uma digital nova.
const marca = (usuarioId: string) => `aconchego.digital-ligada.${usuarioId}`;

export async function digitalLigada(usuarioId: string): Promise<boolean> {
  return (await SecureStore.getItemAsync(marca(usuarioId))) === '1';
}

/** Pede a digital e liga a entrada por ela neste aparelho. */
export async function ligarDigital(usuarioId: string): Promise<boolean> {
  if (!(await vincularBiometria(usuarioId))) return false;
  await SecureStore.setItemAsync(marca(usuarioId), '1');
  return true;
}

export async function desligarDigital(usuarioId: string) {
  await desvincularBiometria(usuarioId);
  await SecureStore.deleteItemAsync(marca(usuarioId));
}

/** Só biometria forte (como a digital). O rosto pela câmera costuma ser fraco. */
export async function biometriaDisponivel(): Promise<boolean> {
  const nivel = await LocalAuthentication.getEnrolledLevelAsync();
  return (
    nivel === LocalAuthentication.SecurityLevel.BIOMETRIC_STRONG &&
    SecureStore.canUseBiometricAuthentication()
  );
}

/** O Android pede a digital para gravar. `true` se ficou ligada. */
export async function vincularBiometria(usuarioId: string): Promise<boolean> {
  const segredo = Array.from(getRandomBytes(32), (b) => b.toString(16).padStart(2, '0')).join('');
  try {
    await SecureStore.setItemAsync(chave(usuarioId), segredo, {
      ...OPCOES,
      authenticationPrompt: 'Confirme a sua digital',
    });
    return true;
  } catch {
    return false;
  }
}

export const desvincularBiometria = (usuarioId: string) =>
  SecureStore.deleteItemAsync(chave(usuarioId), OPCOES).catch(() => {});

export type ResultadoDigital = 'ok' | 'cancelado' | 'invalidada' | 'falhou';

export async function entrarComDigital(usuarioId: string): Promise<ResultadoDigital> {
  try {
    const segredo = await SecureStore.getItemAsync(chave(usuarioId), {
      ...OPCOES,
      authenticationPrompt: 'Entrar no Aconchego',
    });
    // Sem segredo: a chave foi invalidada por uma digital nova no aparelho.
    return segredo ? 'ok' : 'invalidada';
  } catch (erro) {
    return /cancel/i.test(String((erro as Error)?.message)) ? 'cancelado' : 'falhou';
  }
}
