import { CODIGOS_CONHECIDOS, MENSAGEM_GENERICA, mensagemDeErro } from '@/lib/erros';

// Todos os códigos do "Contrato de API" do plano, mais os que as funções acrescentaram.
const CODIGOS_DO_BANCO = [
  'PERFIL_JA_EXISTE', 'EMAIL_NAO_VERIFICADO', 'TERMOS_NAO_ACEITOS', 'TIPO_INVALIDO',
  'SOMENTE_IDOSO', 'SOMENTE_RESPONSAVEL', 'MUITAS_TENTATIVAS', 'PIN_INVALIDO',
  'JA_VINCULADO', 'LIMITE_RESPONSAVEIS', 'VINCULO_NAO_ENCONTRADO', 'VINCULO_NAO_PENDENTE',
  'NAO_AUTENTICADO', 'NOME_INVALIDO', 'VERSAO_INVALIDA', 'PARAMETRO_INVALIDO',
  'PERFIL_NAO_ENCONTRADO', 'PIN_INDISPONIVEL',
];

describe('mensagemDeErro', () => {
  it.each(CODIGOS_DO_BANCO)('conhece o código %s', (codigo) => {
    expect(CODIGOS_CONHECIDOS).toContain(codigo);
    expect(mensagemDeErro({ message: codigo })).toBe(mensagemDeErro(codigo));
    expect(mensagemDeErro(codigo)).not.toContain(codigo);
  });

  it('usa as frases do spec', () => {
    expect(mensagemDeErro('MUITAS_TENTATIVAS')).toBe(
      'Muitas tentativas. Tente de novo em alguns minutos.',
    );
    expect(mensagemDeErro({ code: 'invalid_credentials', message: 'Invalid login credentials' })).toBe(
      'E-mail ou senha incorretos.',
    );
  });

  it('traduz falta de internet', () => {
    expect(mensagemDeErro({ message: 'TypeError: Network request failed' })).toContain('Sem internet');
    expect(mensagemDeErro({ name: 'AuthRetryableFetchError', message: '' })).toContain('Sem internet');
  });

  it('nunca mostra texto técnico', () => {
    for (const erro of [new Error('duplicate key value violates constraint'), null, 42, 'XPTO', { message: 'XPTO_NOVO' }]) {
      expect(mensagemDeErro(erro)).toBe(MENSAGEM_GENERICA);
    }
  });
});
