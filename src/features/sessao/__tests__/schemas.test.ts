import { codigoSchema, emailSchema, erroDe, nomeSchema, senhaSchema } from '@/features/sessao/schemas';

describe('schemas', () => {
  it.each(['', '   ', 'a'.repeat(61)])('recusa o nome "%s"', (nome) => {
    expect(erroDe(nomeSchema, nome)).toBeTruthy();
  });

  it('aceita nome de 1 a 60 letras e tira as pontas', () => {
    expect(nomeSchema.parse('  Maria  ')).toBe('Maria');
    expect(erroDe(nomeSchema, 'a'.repeat(60))).toBeNull();
  });

  it('normaliza o e-mail', () => {
    expect(emailSchema.parse('  Maria@Exemplo.COM ')).toBe('maria@exemplo.com');
    expect(erroDe(emailSchema, 'maria@')).toBe('Confira o e-mail digitado.');
  });

  it('exige 8 caracteres na senha e 6 números no código', () => {
    expect(erroDe(senhaSchema, '1234567')).toBeTruthy();
    expect(erroDe(senhaSchema, '12345678')).toBeNull();
    expect(erroDe(codigoSchema, '12345')).toBeTruthy();
    expect(erroDe(codigoSchema, '12345a')).toBeTruthy();
    expect(erroDe(codigoSchema, '123456')).toBeNull();
  });
});
