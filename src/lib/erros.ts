/**
 * Traduz erros do banco (contrato do plano) e do Supabase Auth para frases do spec.
 * Nunca mostra texto técnico ao idoso: o que não é conhecido vira a frase genérica.
 */

export const MENSAGEM_GENERICA = 'Algo deu errado. Tente de novo.';

const MENSAGENS: Record<string, string> = {
  // Funções do banco (docs/plano-mvp.md, "Contrato de API")
  PERFIL_JA_EXISTE: 'Esta conta já está pronta. Toque em Entrar.',
  EMAIL_NAO_VERIFICADO: 'Falta confirmar o seu e-mail. Digite o código que enviamos.',
  TERMOS_NAO_ACEITOS: 'Para continuar, aceite os Termos de Uso e a Política de Privacidade.',
  TIPO_INVALIDO: MENSAGEM_GENERICA,
  SOMENTE_IDOSO: 'Esta ação é só para quem usa o Aconchego como idoso.',
  SOMENTE_RESPONSAVEL: 'Esta ação é só para quem acompanha um idoso.',
  MUITAS_TENTATIVAS: 'Muitas tentativas. Tente de novo em alguns minutos.',
  PIN_INVALIDO: 'Número inválido ou vencido. Peça um novo número para o idoso.',
  JA_VINCULADO: 'Você já acompanha esta pessoa.',
  LIMITE_RESPONSAVEIS: 'Esta pessoa já tem 3 responsáveis. Para entrar, um deles precisa sair.',
  VINCULO_NAO_ENCONTRADO: 'Não encontramos este acompanhamento. Ele pode já ter sido encerrado.',
  VINCULO_NAO_PENDENTE: 'Este pedido já foi respondido.',
  // Extras das funções
  NAO_AUTENTICADO: 'Sua sessão terminou. Entre de novo.',
  NOME_INVALIDO: 'O nome precisa ter de 1 a 60 letras.',
  VERSAO_INVALIDA: MENSAGEM_GENERICA,
  PARAMETRO_INVALIDO: MENSAGEM_GENERICA,
  PERFIL_NAO_ENCONTRADO: 'Falta terminar o seu cadastro.',
  PIN_INDISPONIVEL: 'Não foi possível gerar o número agora. Tente de novo.',
  // Supabase Auth (campo `code` do erro)
  invalid_credentials: 'E-mail ou senha incorretos.',
  email_not_confirmed: 'Falta confirmar o seu e-mail. Digite o código que enviamos.',
  user_already_exists: 'Este e-mail já tem conta. Quer entrar?',
  email_exists: 'Este e-mail já tem conta. Quer entrar?',
  otp_expired: 'O código venceu. Toque em "Reenviar código".',
  weak_password: 'Senha fraca. Use pelo menos 8 caracteres.',
  over_email_send_rate_limit: 'Muitas tentativas. Tente de novo em alguns minutos.',
  over_request_rate_limit: 'Muitas tentativas. Tente de novo em alguns minutos.',
  over_sms_send_rate_limit: 'Muitas tentativas. Tente de novo em alguns minutos.',
  validation_failed: 'Confira o e-mail digitado.',
  email_address_invalid: 'Confira o e-mail digitado.',
  signup_disabled: MENSAGEM_GENERICA,
};

/** Códigos conhecidos, útil para testes que conferem o contrato inteiro. */
export const CODIGOS_CONHECIDOS = Object.keys(MENSAGENS);

/** O banco devolve o código como mensagem da exceção: só letras maiúsculas e sublinhado. */
const FORMATO_CODIGO_BANCO = /^[A-Z][A-Z_]+$/;

function ehErroDeRede(erro: { name?: unknown; message?: unknown }): boolean {
  const nome = String(erro.name ?? '');
  const mensagem = String(erro.message ?? '').toLowerCase();
  return (
    nome === 'AuthRetryableFetchError' ||
    mensagem.includes('network request failed') ||
    mensagem.includes('failed to fetch')
  );
}

/** Frase para mostrar ao usuário a partir de um código ou de um erro qualquer. */
export function mensagemDeErro(erro: unknown): string {
  if (typeof erro === 'string') return MENSAGENS[erro] ?? MENSAGEM_GENERICA;
  if (typeof erro !== 'object' || erro === null) return MENSAGEM_GENERICA;

  const e = erro as { code?: unknown; message?: unknown; name?: unknown };
  if (typeof e.code === 'string' && MENSAGENS[e.code]) return MENSAGENS[e.code];
  if (typeof e.message === 'string' && FORMATO_CODIGO_BANCO.test(e.message)) {
    return MENSAGENS[e.message] ?? MENSAGEM_GENERICA;
  }
  if (ehErroDeRede(e)) return 'Sem internet. Confira a conexão e tente de novo.';
  return MENSAGEM_GENERICA;
}
