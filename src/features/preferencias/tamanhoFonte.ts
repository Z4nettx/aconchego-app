/** RNF-01: degraus de tamanho, de 90% a 150% do padrão. O índice é o que fica salvo. */
export const ESCALAS = [0.9, 1, 1.1, 1.2, 1.35, 1.5] as const;

export type NivelFonte = number;

export const NIVEL_PADRAO: NivelFonte = 1;
export const NIVEL_MINIMO: NivelFonte = 0;
export const NIVEL_MAXIMO: NivelFonte = ESCALAS.length - 1;

/** Teto do multiplicador total: escala do sistema vezes o nível escolhido no app. */
export const MULTIPLICADOR_TOTAL_MAXIMO = 2.4;

export const CHAVE_TAMANHO_FONTE = '@aconchego/tamanho-fonte';

/** Versões antigas salvavam o nome do nível. */
const NIVEIS_ANTIGOS: Record<string, NivelFonte> = { normal: 1, grande: 3, 'muito-grande': 5 };

export const escalaDe = (nivel: NivelFonte) => ESCALAS[nivel] ?? 1;

/** Lê o valor salvo; o que não for reconhecido cai no padrão. */
export function lerNivelSalvo(valor: string | null): NivelFonte {
  if (valor === null) return NIVEL_PADRAO;
  if (valor in NIVEIS_ANTIGOS) return NIVEIS_ANTIGOS[valor];
  const numero = Number(valor);
  return Number.isInteger(numero) && numero >= NIVEL_MINIMO && numero <= NIVEL_MAXIMO
    ? numero
    : NIVEL_PADRAO;
}

/** "100%" */
export const rotuloDoNivel = (nivel: NivelFonte) => `${Math.round(escalaDe(nivel) * 100)}%`;

/**
 * Valor para `maxFontSizeMultiplier`. O texto já sai multiplicado pelo nível, então o
 * sistema só pode acrescentar o que falta para o total não passar de 2.4.
 */
export function multiplicadorMaximoDoSistema(nivel: NivelFonte): number {
  return MULTIPLICADOR_TOTAL_MAXIMO / escalaDe(nivel);
}
