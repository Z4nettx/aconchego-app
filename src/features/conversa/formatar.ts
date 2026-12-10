import type { Mensagem } from './mensagens';

const dois = (n: number) => String(n).padStart(2, '0');

/** "14:05" para hoje, "ontem, 14:05" ou "09/12, 14:05" para os outros dias. */
export function quandoFoi(iso: string, agora = new Date()): string {
  const d = new Date(iso);
  const hora = `${dois(d.getHours())}:${dois(d.getMinutes())}`;
  const dia = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diferenca = Math.round((dia(agora) - dia(d)) / 86_400_000);
  if (diferenca === 0) return hora;
  if (diferenca === 1) return `ontem, ${hora}`;
  return `${dois(d.getDate())}/${dois(d.getMonth() + 1)}, ${hora}`;
}

/** Quantas mensagens do outro ainda não foram lidas, por conversa. */
export function contarNaoLidas(mensagens: Pick<Mensagem, 'vinculo_id' | 'autor_id' | 'lida_em'>[], meuId: string) {
  const contagem: Record<string, number> = {};
  for (const m of mensagens) {
    if (m.autor_id !== meuId && !m.lida_em) contagem[m.vinculo_id] = (contagem[m.vinculo_id] ?? 0) + 1;
  }
  return contagem;
}
