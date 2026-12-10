import { z } from 'zod';

// Mesmas regras do banco (nome de 1 a 60) e do Auth (senha mínima de 8, código de 6).
export const nomeSchema = z
  .string()
  .trim()
  .min(1, 'Escreva o seu nome.')
  .max(60, 'O nome precisa ter no máximo 60 letras.');

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email('Confira o e-mail digitado.'));

export const senhaSchema = z.string().min(8, 'A senha precisa ter pelo menos 8 caracteres.');

export const codigoSchema = z.string().regex(/^[0-9]{6}$/, 'O código tem 6 números.');

/** Devolve a primeira mensagem de erro, ou `null` se o valor serve. */
export function erroDe(schema: z.ZodType, valor: unknown): string | null {
  const resultado = schema.safeParse(valor);
  return resultado.success ? null : resultado.error.issues[0].message;
}
