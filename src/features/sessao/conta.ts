import { VERSAO_TERMOS } from '@/content/legal/versao';
import { mensagemDeErro } from '@/lib/erros';
import { supabase } from '@/lib/supabase';

import type { Papel } from './destino';
import { marcarEntradaRecente } from './entradaRecente';

/** `erro: null` quando deu certo; senão, a frase pronta para mostrar. */
export type Resultado = { erro: string | null; codigo?: string };

const OK: Resultado = { erro: null };

const falha = (erro: unknown): Resultado => ({
  erro: mensagemDeErro(erro),
  codigo: (erro as { code?: string })?.code,
});

export async function cadastrar(email: string, senha: string): Promise<Resultado> {
  const { data, error } = await supabase.auth.signUp({ email, password: senha });
  if (error) return falha(error);
  // Com a confirmação ligada, o Supabase não avisa que o e-mail já tem conta: devolve um
  // usuário de fachada, sem identidades, e não envia nada.
  if (data.user?.identities?.length === 0) return falha({ code: 'user_already_exists' });
  return OK;
}

export async function confirmarCodigo(
  email: string,
  codigo: string,
  senha?: string,
): Promise<Resultado> {
  const { error } = await supabase.auth.verifyOtp({ email, token: codigo, type: 'email' });
  if (!error) {
    if (senha) await gravarSenha(senha);
    return OK;
  }
  // Código errado e código vencido chegam com o mesmo `otp_expired`.
  if (error.code === 'otp_expired') {
    return {
      erro: 'Código incorreto ou vencido. Confira o e-mail ou toque em "Reenviar código".',
      codigo: error.code,
    };
  }
  return falha(error);
}

/**
 * Quem começou um cadastro, não digitou o código e recomeçou ficaria com a senha da
 * primeira tentativa: o Supabase não a troca no segundo `signUp`. Depois do código
 * certo, vale a senha digitada agora.
 */
async function gravarSenha(senha: string) {
  const { error } = await supabase.auth.updateUser({ password: senha });
  if (error && error.code !== 'same_password' && __DEV__) {
    console.warn('conta: falha ao gravar a senha', error);
  }
}

export async function reenviarCodigo(email: string): Promise<Resultado> {
  const { error } = await supabase.auth.resend({ type: 'signup', email });
  return error ? falha(error) : OK;
}

export async function entrar(email: string, senha: string): Promise<Resultado> {
  const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
  if (error) return falha(error);
  marcarEntradaRecente();
  return OK;
}

export async function criarPerfil(
  papel: Papel,
  nome: string,
  aceitaSaude: boolean,
): Promise<Resultado> {
  const { error } = await supabase.rpc('criar_perfil', {
    p_papel: papel,
    p_nome: nome.trim(),
    p_versao_termos: VERSAO_TERMOS,
    p_aceita_saude: aceitaSaude,
  });
  // Segunda tentativa depois de a resposta da primeira se perder: o perfil já está lá.
  if (!error || error.message === 'PERFIL_JA_EXISTE') return OK;
  return falha(error);
}
