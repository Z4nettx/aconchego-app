import type { Grupo } from '@/features/sessao/destino';

export type Parametros = Record<string, string>;

export type RotaSalva = {
  caminho: string;
  /** Grupo de telas onde a rota vive, ou `null` se ela está fora dos grupos. */
  grupo: Grupo | null;
  parametros: Parametros;
};

export type RotaParaAbrir = { pathname: string; params: Parametros };

/** Nunca retomadas: não têm conteúdo próprio. */
const NUNCA = ['/', '/_sitemap'];

/** Telas de desenvolvimento: só voltam em build de desenvolvimento. */
const DE_DESENVOLVIMENTO = ['/amostra'];

/** Parâmetro que não seja texto simples é descartado. */
export function apenasTexto(parametros: unknown): Parametros {
  if (typeof parametros !== 'object' || parametros === null) return {};
  return Object.fromEntries(
    Object.entries(parametros).filter((par): par is [string, string] => typeof par[1] === 'string'),
  );
}

/**
 * Qual tela reabrir (RN-43), ou `null` para ficar no início. Diálogos de confirmação não
 * são rotas no app, então nunca são retomados (RN-45).
 */
export function decidirRotaInicial(
  salva: RotaSalva | null,
  grupoAtual: Grupo,
  desenvolvimento: boolean,
): RotaParaAbrir | null {
  const caminho = salva?.caminho;
  if (!salva || typeof caminho !== 'string' || !caminho.startsWith('/')) return null;
  if (NUNCA.includes(caminho)) return null;

  const permitida = DE_DESENVOLVIMENTO.includes(caminho)
    ? desenvolvimento
    : salva.grupo === grupoAtual;

  return permitida ? { pathname: caminho, params: apenasTexto(salva.parametros) } : null;
}
