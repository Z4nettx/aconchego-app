// Tokens de design do Aconchego. Regras do spec: RNF-01 (fonte), RNF-02 (alvo de toque),
// RNF-03 (contraste mínimo 7:1, WCAG AAA).

export const cores = {
  fundo: '#FFF8F0',
  superficie: '#FFFFFF',
  texto: '#2B2118',
  textoSuave: '#5C4A3D',
  borda: '#8C7B6D',
  primaria: '#8A3B12',
  textoSobrePrimaria: '#FFFFFF',
  perigo: '#A1121B',
  textoSobrePerigo: '#FFFFFF',
  sucesso: '#1B5E20',
  textoSobreSucesso: '#FFFFFF',
} as const;

/** Pares texto/fundo usados no app. O teste de contraste percorre esta lista. */
export const paresDeContraste = [
  { nome: 'texto sobre fundo', texto: cores.texto, fundo: cores.fundo },
  { nome: 'texto sobre superfície', texto: cores.texto, fundo: cores.superficie },
  { nome: 'texto suave sobre fundo', texto: cores.textoSuave, fundo: cores.fundo },
  { nome: 'texto suave sobre superfície', texto: cores.textoSuave, fundo: cores.superficie },
  { nome: 'botão primário', texto: cores.textoSobrePrimaria, fundo: cores.primaria },
  { nome: 'botão de perigo', texto: cores.textoSobrePerigo, fundo: cores.perigo },
  { nome: 'selo de sucesso', texto: cores.textoSobreSucesso, fundo: cores.sucesso },
  { nome: 'perigo sobre fundo', texto: cores.perigo, fundo: cores.fundo },
  { nome: 'primária sobre fundo', texto: cores.primaria, fundo: cores.fundo },
] as const;

export const CONTRASTE_MINIMO = 7;

export const fonte = {
  corpo: 20,
  destaque: 24,
  titulo: 28,
} as const;

/** RNF-02: alvo de toque mínimo, acima dos 44pt usuais por causa de tremor e baixa precisão. */
export const ALVO_MINIMO = 56;

/** Espaçamentos em múltiplos de 8. */
export const espaco = {
  pequeno: 8,
  medio: 16,
  grande: 24,
  enorme: 32,
} as const;

export const raio = 16;
