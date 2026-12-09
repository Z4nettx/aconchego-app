export type NivelFonte = 'normal' | 'grande' | 'muito-grande';

export const NIVEIS_FONTE: readonly NivelFonte[] = ['normal', 'grande', 'muito-grande'];

export const MULTIPLICADOR_POR_NIVEL: Record<NivelFonte, number> = {
  normal: 1,
  grande: 1.2,
  'muito-grande': 1.4,
};

export const ROTULO_POR_NIVEL: Record<NivelFonte, string> = {
  normal: 'Normal',
  grande: 'Grande',
  'muito-grande': 'Muito grande',
};

/** Teto do multiplicador total: escala do sistema vezes o nível escolhido no app. */
export const MULTIPLICADOR_TOTAL_MAXIMO = 2.4;

export const CHAVE_TAMANHO_FONTE = '@aconchego/tamanho-fonte';

export function ehNivelFonte(valor: unknown): valor is NivelFonte {
  return typeof valor === 'string' && (NIVEIS_FONTE as readonly string[]).includes(valor);
}

/**
 * Valor para `maxFontSizeMultiplier`. O texto já sai multiplicado pelo nível, então o
 * sistema só pode acrescentar o que falta para o total não passar de 2.4
 * (escala 2.0 do sistema com "muito grande" daria 2.8 e quebraria o layout).
 */
export function multiplicadorMaximoDoSistema(nivel: NivelFonte): number {
  return MULTIPLICADOR_TOTAL_MAXIMO / MULTIPLICADOR_POR_NIVEL[nivel];
}
