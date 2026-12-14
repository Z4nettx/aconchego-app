/**
 * Entende respostas faladas curtas em português, sem internet e sem IA: o reconhecimento
 * de voz do celular devolve o texto, e estas regras tiram dele números, horários, datas e
 * escolhas. Tudo o que for entendido aparece na tela para a pessoa conferir antes de salvar.
 */
import type { TipoRemedio } from '@/features/remedios/agenda';
import type { Categoria } from '@/features/contas/organizar';
import { NOMES_MES, paraIso, somarDias } from '@/lib/datas';

/** Minúsculas, sem acento, sem pontuação solta. Mantém dígitos, ":" e ",". */
export function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/r\$/g, ' reais ')
    .replace(/(\d)\s*(h)\b/g, '$1h')
    .replace(/[^a-z0-9:,\s]/g, ' ')
    .replace(/,(?!\d)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const palavras = (texto: string) => normalizar(texto).split(' ').filter(Boolean);

const UNIDADES: Record<string, number> = {
  zero: 0, um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7,
  oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, quatorze: 14, catorze: 14,
  quinze: 15, dezesseis: 16, dezasseis: 16, dezessete: 17, dezoito: 18, dezenove: 19,
  vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80,
  noventa: 90, cem: 100, cento: 100, duzentos: 200, duzentas: 200, trezentos: 300,
  trezentas: 300, quatrocentos: 400, quinhentos: 500, seiscentos: 600, setecentos: 700,
  oitocentos: 800, novecentos: 900,
};

const DIGITOS = /^\d+(,\d+)?$/;

/**
 * Número que começa na palavra `i`: "2", "1,5", "dois", "cento e cinquenta", "um e meio",
 * "meio", "mil e duzentos". Devolve o valor e a posição logo depois dele.
 */
export function numeroEm(tokens: string[], i: number): { valor: number; fim: number } | null {
  const t = tokens[i];
  if (t === undefined) return null;
  if (DIGITOS.test(t)) {
    let valor = Number(t.replace(',', '.'));
    let fim = i + 1;
    if (tokens[fim] === 'e' && (tokens[fim + 1] === 'meio' || tokens[fim + 1] === 'meia')) {
      valor += 0.5;
      fim += 2;
    }
    return { valor, fim };
  }
  if (t === 'meio' || t === 'meia') return { valor: 0.5, fim: i + 1 };
  if (!(t in UNIDADES) && t !== 'mil') return null;

  let total = 0;
  let atual = 0;
  let j = i;
  while (j < tokens.length) {
    const p = tokens[j];
    if (p === 'mil') {
      total += (atual || 1) * 1000;
      atual = 0;
    } else if (p in UNIDADES) {
      atual += UNIDADES[p];
    } else break;
    j++;
    const seguinte = tokens[j + 1];
    if (tokens[j] === 'e' && seguinte && (seguinte in UNIDADES || seguinte === 'mil')) j++;
    else if (tokens[j] === 'e' && (seguinte === 'meio' || seguinte === 'meia')) {
      return { valor: total + atual + 0.5, fim: j + 2 };
    }
  }
  return { valor: total + atual, fim: j };
}

/** O primeiro número dito, em qualquer lugar da frase. */
export function numeroFalado(texto: string): number | null {
  const tokens = palavras(texto);
  for (let i = 0; i < tokens.length; i++) {
    const n = numeroEm(tokens, i);
    if (n) return n.valor;
  }
  return null;
}

export function tipoFalado(texto: string): TipoRemedio | null {
  const t = normalizar(texto);
  if (/comprimid|pilula|capsula|drage/.test(t)) return 'comprimido';
  if (/gota/.test(t)) return 'gotas';
  if (/\bpo\b|sache|medida|colher|envelope/.test(t)) return 'po';
  return null;
}

/** Horário fixo de cada parte do dia, quando a pessoa não diz a hora. */
export const PERIODOS = [
  { chave: 'manha', rotulo: 'De manhã', hora: '08:00', palavras: ['manha', 'cafe'] },
  { chave: 'almoco', rotulo: 'No almoço', hora: '12:00', palavras: ['almoco', 'meio dia', 'meiodia'] },
  { chave: 'tarde', rotulo: 'À tarde', hora: '15:00', palavras: ['tarde'] },
  { chave: 'noite', rotulo: 'À noite', hora: '20:00', palavras: ['noite', 'jantar'] },
  { chave: 'dormir', rotulo: 'Antes de dormir', hora: '22:00', palavras: ['dormir', 'deitar'] },
] as const;

const dois = (n: number) => String(n).padStart(2, '0');

/**
 * Horários ditos: "às 8 e às 20", "8h", "20:30", "oito e meia", "8 da noite", "de manhã e
 * à noite", "antes de dormir". Devolve "HH:MM" em ordem, sem repetir.
 */
export function horariosFalados(texto: string): string[] {
  const tokens = palavras(texto);
  const usados = new Set<number>();
  const achados: string[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    let hora: number | null = null;
    let minuto = 0;
    let fim = i + 1;

    const relogio = /^(\d{1,2})(?:h|:)(\d{2})?$/.exec(t);
    if (relogio) {
      hora = Number(relogio[1]);
      minuto = Number(relogio[2] ?? 0);
    } else {
      const n = numeroEm(tokens, i);
      const anterior = tokens[i - 1];
      if (n && Number.isInteger(n.valor) && n.valor <= 23) {
        const depois = tokens[n.fim] ?? '';
        const marcado =
          anterior === 'as' ||
          anterior === 'a' ||
          depois.startsWith('hora') ||
          (depois === 'da' && ['manha', 'tarde', 'noite'].includes(tokens[n.fim + 1] ?? ''));
        if (marcado) {
          hora = n.valor;
          fim = n.fim;
        }
      } else if (n && n.valor % 1 === 0.5 && n.valor < 24 && (anterior === 'as' || anterior === 'a')) {
        hora = Math.floor(n.valor);
        minuto = 30;
        fim = n.fim;
      }
    }
    if (hora === null || hora > 23 || minuto > 59) continue;

    if (tokens[fim]?.startsWith('hora')) fim++;
    if (tokens[fim] === 'e' && (tokens[fim + 1] === 'meia' || tokens[fim + 1] === 'meio')) {
      minuto = 30;
      fim += 2;
    }
    if (tokens[fim] === 'da' || tokens[fim] === 'de') {
      const periodo = tokens[fim + 1];
      if ((periodo === 'tarde' || periodo === 'noite') && hora < 12) hora += 12;
      if (periodo === 'manha' || periodo === 'tarde' || periodo === 'noite') usados.add(fim + 1);
    }
    achados.push(`${dois(hora)}:${dois(minuto)}`);
    i = fim - 1;
  }

  const juntos = tokens.join(' ');
  for (const p of PERIODOS) {
    const indice = tokens.findIndex((t, i) => !usados.has(i) && (p.palavras as readonly string[]).includes(t));
    const frase = p.palavras.some((x) => x.includes(' ') && juntos.includes(x));
    if (indice >= 0 || frase) achados.push(p.hora);
  }

  return [...new Set(achados)].sort();
}

export function simOuNao(texto: string): boolean | null {
  const t = normalizar(texto);
  if (/\b(nao|negativo|nunca)\b/.test(t)) return false;
  if (/\b(sim|isso|claro|pode|certo|correto|uhum|aham|todo dia|todos os dias|todo mes)\b/.test(t)) return true;
  return null;
}

/** "Sempre" vira uso contínuo; "7 dias", "uma semana", "um mês" viram quantos dias. */
export function duracaoFalada(texto: string): { continuo: true } | { dias: number } | null {
  const tokens = palavras(texto);
  const t = tokens.join(' ');
  if (/\b(sempre|continuo|sem parar|nao para|para sempre|sem data)\b/.test(t)) return { continuo: true };
  for (let i = 0; i < tokens.length; i++) {
    const n = numeroEm(tokens, i);
    if (!n) continue;
    const unidade = tokens[n.fim] ?? '';
    if (unidade.startsWith('dia')) return { dias: n.valor };
    if (unidade.startsWith('semana')) return { dias: n.valor * 7 };
    if (unidade.startsWith('mes')) return { dias: n.valor * 30 };
  }
  return null;
}

const DIAS_FALADOS = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];

/** Dias da semana ditos, de 1 (domingo) a 7 (sábado). */
export function diasDaSemanaFalados(texto: string): number[] {
  const t = normalizar(texto);
  return DIAS_FALADOS.map((d, i) => (t.includes(d) ? i + 1 : 0)).filter(Boolean);
}

/** Palavras que só enchem a frase antes do nome. */
const ENCHIMENTO = new Set([
  'eu', 'tomo', 'tomar', 'vou', 'preciso', 'o', 'a', 'os', 'as', 'remedio', 'remedios', 'nome',
  'e', 'se', 'chama', 'conta', 'da', 'do', 'minha', 'meu', 'tenho', 'que', 'pagar', 'quero',
  'adicionar', 'colocar', 'um', 'uma',
]);

/** Separa a frase em palavras originais e normalizadas, alinhadas. */
function alinhar(texto: string) {
  const originais = texto.replace(/[;!?]|[,.](?!\d)/g, ' ').split(/\s+/).filter(Boolean);
  const normalizadas = originais.map((p) => normalizar(p));
  return { originais, normalizadas };
}

const primeiraMaiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Tira o enchimento do começo e do fim, e põe a primeira letra em maiúscula. */
function limparNome(originais: string[], normalizadas: string[], ate: number): string | undefined {
  let ini = 0;
  let fim = ate;
  while (ini < fim && ENCHIMENTO.has(normalizadas[ini])) ini++;
  while (fim > ini && ['de', 'e', 'que', 'da', 'do'].includes(normalizadas[fim - 1])) fim--;
  const nome = originais.slice(ini, fim).join(' ').trim();
  return nome ? primeiraMaiuscula(nome) : undefined;
}

export type RemedioFalado = {
  nome?: string;
  tipo?: TipoRemedio;
  quantidade?: number;
  massa_mg?: number;
  horarios?: string[];
  /** De 1 (domingo) a 7; os 7 quando diz "todo dia". */
  dias?: number[];
  duracao?: { continuo: true } | { dias: number };
  cuidado?: string;
};

const CUIDADOS_FALADOS: [RegExp, string][] = [
  [/\bem jejum\b|\bjejum\b/, 'Em jejum'],
  [/\bantes de comer\b|\bantes da(s)? refeic/, 'Antes de comer'],
  [/\bdepois de comer\b|\bapos (as )?refeic|\bdepois da(s)? refeic/, 'Depois de comer'],
  [/\bcom (bastante )?agua\b/, 'Com bastante água'],
];

const PALAVRA_DE_PARADA = /^(comprimid|pilula|capsula|gota|po$|sache|medida|colher|de$|as$|manha|tarde|noite|almoco|dormir|todo|toda|por$|mg$|miligrama|em$|antes$|depois$|com$|durante$|ao$|diariamente)/;

/**
 * Uma frase inteira sobre o remédio: "Losartana de 50, um comprimido de manhã e um de noite".
 * O nome é o que vem antes do primeiro número ou palavra conhecida.
 */
export function entenderFraseRemedio(texto: string): RemedioFalado {
  const { originais, normalizadas } = alinhar(texto);
  const resultado: RemedioFalado = {};

  // O nome começa na primeira palavra que não é enchimento ("eu tomo o...").
  const inicio = Math.max(0, normalizadas.findIndex((t) => !ENCHIMENTO.has(t)));
  let corte = normalizadas.length;
  for (let i = inicio + 1; i < normalizadas.length; i++) {
    const t = normalizadas[i];
    const ehNumero = numeroEm(normalizadas, i) !== null;
    if (ehNumero || PALAVRA_DE_PARADA.test(t)) {
      // "de" só corta quando vem antes de número ou de parte do dia: "Ácido de...", não.
      if (t === 'de') {
        const prox = normalizadas[i + 1] ?? '';
        if (!numeroEm(normalizadas, i + 1) && !/manha|tarde|noite/.test(prox)) continue;
      }
      corte = i;
      break;
    }
  }
  resultado.nome = limparNome(originais, normalizadas, corte);

  const resto = normalizadas.slice(corte);
  const tipo = tipoFalado(resto.join(' '));
  if (tipo) resultado.tipo = tipo;

  // mg: "de 50" logo depois do nome, ou "50 mg" em qualquer lugar.
  for (let i = 0; i < resto.length; i++) {
    const n = numeroEm(resto, i);
    if (!n) continue;
    const depois = resto[n.fim] ?? '';
    const deLogoAposNome = i === 1 && resto[0] === 'de' && !tipoFalado(depois);
    if (/^(mg|miligrama)/.test(depois) || deLogoAposNome) {
      resultado.massa_mg = n.valor;
      resto.splice(i, n.fim - i + (/^(mg|miligrama)/.test(depois) ? 1 : 0));
      break;
    }
  }

  // Quantidade: número seguido do tipo, ou o primeiro número que não é hora.
  for (let i = 0; i < resto.length; i++) {
    const n = numeroEm(resto, i);
    if (!n) continue;
    const depois = resto[n.fim] ?? '';
    const anterior = resto[i - 1];
    const ehDuracao = /^(dia|semana|mes)/.test(depois);
    const ehHora = anterior === 'as' || anterior === 'a' || depois.startsWith('hora') || /^\d{1,2}(h|:)/.test(resto[i]);
    if (tipoFalado(depois) || (!ehDuracao && !ehHora && anterior !== 'por')) {
      resultado.quantidade = n.valor;
      break;
    }
  }

  const frase = resto.join(' ');
  const horarios = horariosFalados(frase);
  if (horarios.length) resultado.horarios = horarios;

  const diasDitos = diasDaSemanaFalados(frase);
  if (diasDitos.length) resultado.dias = diasDitos;
  else if (/\btodo(s)? (o )?(os )?dias?\b|\bdiariamente\b/.test(frase)) resultado.dias = [1, 2, 3, 4, 5, 6, 7];

  const duracao = duracaoFalada(frase);
  if (duracao) resultado.duracao = duracao;

  const cuidado = CUIDADOS_FALADOS.find(([re]) => re.test(frase));
  if (cuidado) resultado.cuidado = cuidado[1];
  return resultado;
}

export function categoriaFalada(texto: string): Categoria | null {
  const t = normalizar(texto);
  if (/\b(luz|energia|eletric|enel|cemig|copel|light|celesc)/.test(t)) return 'luz';
  if (/\b(agua|sabesp|saneamento|esgoto)/.test(t)) return 'agua';
  if (/\b(gas|botijao|comgas)\b/.test(t)) return 'gas';
  if (/\b(telefone|internet|celular|wifi|tv|net|vivo|claro|tim|oi)\b/.test(t)) return 'telefone_internet';
  if (/\bcartao\b/.test(t)) return 'cartao';
  if (/\b(mercado|compras|supermercado|feira)\b/.test(t)) return 'mercado';
  if (/\b(aluguel|condominio|iptu|casa|apartamento)\b/.test(t)) return 'moradia';
  if (/\b(saude|plano|farmacia|remedio|unimed|convenio)\b/.test(t)) return 'saude';
  return null;
}

/** Valor em centavos: "R$ 150,75", "150 reais e 75 centavos", "cento e cinquenta reais". */
export function valorFalado(texto: string): number | null {
  const t = normalizar(texto);
  const comVirgula = /(\d{1,3}(?:\.\d{3})*|\d+),(\d{1,2})\b/.exec(texto.replace(/\s/g, ''));
  if (comVirgula) {
    const centavos = Number(comVirgula[1].replace(/\./g, '')) * 100 + Number(comVirgula[2].padEnd(2, '0'));
    return centavos > 0 ? centavos : null;
  }
  const tokens = t.split(' ');
  let reais: number | null = null;
  let centavos = 0;
  for (let i = 0; i < tokens.length; i++) {
    const n = numeroEm(tokens, i);
    if (!n) continue;
    const depois = tokens[n.fim] ?? '';
    if (depois.startsWith('rea') || depois === 'real') {
      reais = n.valor;
      i = n.fim;
    } else if (depois.startsWith('centavo')) {
      centavos = n.valor;
      i = n.fim;
    } else if (reais !== null && tokens[i - 1] === 'e' && centavos === 0) {
      centavos = n.valor;
      i = n.fim - 1;
    } else if (reais === null && !['dia', 'vence', 'vencimento'].includes(tokens[i - 1] ?? '')) {
      reais = n.valor;
      i = n.fim - 1;
    }
  }
  if (reais === null && centavos === 0) return null;
  const total = Math.round((reais ?? 0) * 100) + Math.round(centavos);
  return total > 0 && total < 100_000_000 ? total : null;
}

const MESES = NOMES_MES.map((m) => normalizar(m));

function dataValida(ano: number, mes: number, dia: number): string | null {
  const d = new Date(ano, mes - 1, dia);
  return d.getMonth() === mes - 1 && d.getDate() === dia ? paraIso(d) : null;
}

/**
 * Dia de vencimento: "hoje", "amanhã", "dia 10", "10 de janeiro", "10/01". Sem mês, vale o
 * próximo dia 10 a partir de hoje.
 */
export function dataFalada(texto: string, hoje: string): string | null {
  const t = normalizar(texto);
  if (/\bhoje\b/.test(t)) return hoje;
  if (/\bamanha\b/.test(t)) return somarDias(hoje, 1);
  const [anoHoje, mesHoje, diaHoje] = hoje.split('-').map(Number);

  const barra = /\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/.exec(texto);
  if (barra) {
    const dia = Number(barra[1]);
    const mes = Number(barra[2]);
    let ano = barra[3] ? Number(barra[3].length === 2 ? `20${barra[3]}` : barra[3]) : anoHoje;
    if (!barra[3] && (mes < mesHoje || (mes === mesHoje && dia < diaHoje))) ano++;
    return dataValida(ano, mes, dia);
  }

  const tokens = t.split(' ');
  for (let i = 0; i < tokens.length; i++) {
    const n = numeroEm(tokens, i);
    if (!n || !Number.isInteger(n.valor) || n.valor < 1 || n.valor > 31) continue;
    const anterior = tokens[i - 1];
    const mesDito = tokens[n.fim] === 'de' ? MESES.indexOf(tokens[n.fim + 1] ?? '') : -1;
    if (anterior !== 'dia' && mesDito < 0) continue;
    const dia = n.valor;
    if (mesDito >= 0) {
      const mes = mesDito + 1;
      const ano = mes < mesHoje || (mes === mesHoje && dia < diaHoje) ? anoHoje + 1 : anoHoje;
      return dataValida(ano, mes, dia);
    }
    if (dia >= diaHoje) {
      const neste = dataValida(anoHoje, mesHoje, dia);
      if (neste) return neste;
    }
    const proximoMes = mesHoje === 12 ? 1 : mesHoje + 1;
    return dataValida(mesHoje === 12 ? anoHoje + 1 : anoHoje, proximoMes, dia);
  }
  return null;
}

export type ContaFalada = {
  descricao?: string;
  categoria?: Categoria;
  centavos?: number;
  vencimento?: string;
  recorrente?: boolean;
};

/** Uma frase inteira sobre a conta: "Conta de luz, 150 reais, vence dia 10, todo mês". */
export function entenderFraseConta(texto: string, hoje: string): ContaFalada {
  const { originais, normalizadas } = alinhar(texto);
  const resultado: ContaFalada = {};

  let corte = normalizadas.length;
  for (let i = 0; i < normalizadas.length; i++) {
    const t = normalizadas[i];
    const ehNumero = numeroEm(normalizadas, i) !== null && !ENCHIMENTO.has(t);
    if (i > 0 && (ehNumero || /^(vence|vencimento|dia$|reais|real$|todo$|toda$|so$|valor)/.test(t))) {
      corte = i;
      break;
    }
  }
  const nome = originais.slice(0, corte).join(' ').trim();
  if (nome) resultado.descricao = primeiraMaiuscula(nome.replace(/^(eu tenho|tenho|preciso pagar|a|uma)\s+/i, ''));

  const categoria = categoriaFalada(texto);
  if (categoria) resultado.categoria = categoria;

  const resto = normalizadas.slice(corte).join(' ');
  const vencimento = dataFalada(resto, hoje);
  if (vencimento) resultado.vencimento = vencimento;
  const semData = resto.replace(/\b(dia|vence|vencimento|no dia)\s+\S+(\s+de\s+\S+)?/g, ' ');
  const centavos = valorFalado(semData);
  if (centavos) resultado.centavos = centavos;

  if (/\btodo mes\b|\btodos os meses\b|\bmensal/.test(resto)) resultado.recorrente = true;
  if (/\bso (esta|essa) vez\b|\buma vez\b|\bso uma\b/.test(resto)) resultado.recorrente = false;
  return resultado;
}
