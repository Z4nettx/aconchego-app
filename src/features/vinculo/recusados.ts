import { lerRascunho, salvarRascunho } from '@/lib/persistencia';

import type { Vinculo } from './useVinculos';

export type Item = { id: string; nome: string };
export type Memoria = { pendentes: Item[]; recusados: Item[] };

const NOME = 'pedidos-enviados';
const VAZIA: Memoria = { pendentes: [], recusados: [] };

/**
 * Pedido que estava pendente e sumiu da lista foi encerrado sem aceite. Depois disso o
 * banco não deixa mais ler o nome do idoso, por isso ele fica guardado no aparelho.
 */
export function conferir(memoria: Memoria, abertos: Vinculo[]): Memoria {
  const sumidos = memoria.pendentes.filter((p) => !abertos.some((v) => v.id === p.id));
  return {
    pendentes: abertos
      .filter((v) => v.status === 'pendente')
      .map(({ id, nome }) => ({ id, nome })),
    recusados: [
      ...memoria.recusados,
      ...sumidos.filter((s) => !memoria.recusados.some((r) => r.id === s.id)),
    ],
  };
}

const ler = async (usuarioId: string) =>
  (await lerRascunho<Memoria>(usuarioId, NOME)) ?? VAZIA;

export async function atualizarMemoria(usuarioId: string, abertos: Vinculo[]) {
  const nova = conferir(await ler(usuarioId), abertos);
  await salvarRascunho(usuarioId, NOME, nova);
  return nova.recusados;
}

export async function esquecerPendente(usuarioId: string, vinculoId: string) {
  const memoria = await ler(usuarioId);
  await salvarRascunho(usuarioId, NOME, {
    ...memoria,
    pendentes: memoria.pendentes.filter((p) => p.id !== vinculoId),
  });
}

export async function dispensarAviso(usuarioId: string, vinculoId: string) {
  const memoria = await ler(usuarioId);
  const recusados = memoria.recusados.filter((r) => r.id !== vinculoId);
  await salvarRascunho(usuarioId, NOME, { ...memoria, recusados });
  return recusados;
}
