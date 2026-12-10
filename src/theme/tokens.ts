// Tokens de design do Aconchego. Regras do spec: RNF-01 (fonte), RNF-02 (alvo de toque),
// RNF-03 (contraste mínimo 7:1, WCAG AAA).

export const cores = {
  fundo: '#FBF6EF',
  superficie: '#FFFFFF',
  /** Trilho das abas e fundo de campos de escolha. */
  superficieSuave: '#F3EADF',
  texto: '#2B2118',
  textoSuave: '#5C4A3D',
  /** Contorno de campos: precisa aparecer (contraste de 3:1 para elementos de tela). */
  borda: '#8C7B6D',
  /** Linha delicada de cartões, só decorativa. */
  bordaLeve: '#E8DED2',
  primaria: '#8A3B12',
  textoSobrePrimaria: '#FFFFFF',
  perigo: '#8E0F18',
  textoSobrePerigo: '#FFFFFF',
  fundoPerigo: '#FBE9EA',
  sucesso: '#1B5E20',
  textoSobreSucesso: '#FFFFFF',
  sombra: '#5C4A3D',
  /** Amarelo de "a pagar": só em ponto, sempre com contorno `duvidas.cor`. */
  amarelo: '#F2B200',
  /** Azul de "começa um remédio" no calendário. */
  azulInicio: '#1A5290',
} as const;

/** Cor de cada módulo (RN-67): `cor` para ícone, texto e pílula; `fundo` para o círculo do ícone. */
export const modulos = {
  remedios: { cor: '#22573F', fundo: '#E3F1E9' },
  contas: { cor: '#174F6E', fundo: '#E2EEF6' },
  responsavel: { cor: '#7A2640', fundo: '#F8E5EB' },
  duvidas: { cor: '#6A4700', fundo: '#FBF0D4' },
} as const;

export type Modulo = keyof typeof modulos;

/** Pares texto/fundo usados no app. O teste de contraste percorre esta lista. */
export const paresDeContraste = [
  { nome: 'texto sobre fundo', texto: cores.texto, fundo: cores.fundo },
  { nome: 'texto sobre superfície', texto: cores.texto, fundo: cores.superficie },
  { nome: 'texto sobre superfície suave', texto: cores.texto, fundo: cores.superficieSuave },
  { nome: 'texto suave sobre fundo', texto: cores.textoSuave, fundo: cores.fundo },
  { nome: 'texto suave sobre superfície', texto: cores.textoSuave, fundo: cores.superficie },
  { nome: 'texto suave sobre superfície suave', texto: cores.textoSuave, fundo: cores.superficieSuave },
  { nome: 'botão primário', texto: cores.textoSobrePrimaria, fundo: cores.primaria },
  { nome: 'botão de perigo', texto: cores.textoSobrePerigo, fundo: cores.perigo },
  { nome: 'selo de sucesso', texto: cores.textoSobreSucesso, fundo: cores.sucesso },
  { nome: 'perigo sobre fundo', texto: cores.perigo, fundo: cores.fundo },
  { nome: 'perigo sobre fundo de perigo', texto: cores.perigo, fundo: cores.fundoPerigo },
  { nome: 'primária sobre fundo', texto: cores.primaria, fundo: cores.fundo },
  { nome: 'azul de início sobre superfície', texto: cores.azulInicio, fundo: cores.superficie },
  ...Object.entries(modulos).flatMap(([nome, m]) => [
    { nome: `${nome} sobre superfície`, texto: m.cor, fundo: cores.superficie },
    { nome: `${nome} sobre o próprio fundo`, texto: m.cor, fundo: m.fundo },
    { nome: `branco sobre ${nome}`, texto: cores.textoSobrePrimaria, fundo: m.cor },
  ]),
] as const;

export const CONTRASTE_MINIMO = 7;

/** Poppins, embutida no app pelo plugin do expo-font (pesos 400 a 800). */
export const FAMILIA = 'Poppins';

/** RNF-01: tamanho padrão, multiplicado pela escolha da pessoa em Configurações. */
export const fonte = {
  pequeno: 15,
  corpo: 18,
  destaque: 21,
  titulo: 26,
} as const;

/** RNF-02: alvo de toque mínimo, acima dos 44pt usuais por causa de tremor e baixa precisão. */
export const ALVO_MINIMO = 56;

/** Espaçamentos em múltiplos de 4. */
export const espaco = {
  minimo: 4,
  pequeno: 8,
  medio: 16,
  grande: 24,
  enorme: 32,
} as const;

export const raio = 20;

/** Sombra suave dos cartões (Android usa `elevation`). */
export const sombra = {
  shadowColor: cores.sombra,
  shadowOpacity: 0.12,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 3 },
  elevation: 2,
} as const;
