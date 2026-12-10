import type { Marca } from '@/components/Calendario';
import { curta, diasEntre } from '@/lib/datas';
import { cores, modulos } from '@/theme/tokens';

export type Categoria =
  | 'agua'
  | 'luz'
  | 'gas'
  | 'telefone_internet'
  | 'cartao'
  | 'mercado'
  | 'moradia'
  | 'saude'
  | 'outros';

/** RN-73, na ordem em que aparecem para escolher. */
export const CATEGORIAS: { valor: Categoria; rotulo: string }[] = [
  { valor: 'luz', rotulo: 'Luz' },
  { valor: 'agua', rotulo: 'Água' },
  { valor: 'gas', rotulo: 'Gás' },
  { valor: 'telefone_internet', rotulo: 'Telefone e internet' },
  { valor: 'cartao', rotulo: 'Cartão de crédito' },
  { valor: 'mercado', rotulo: 'Mercado' },
  { valor: 'moradia', rotulo: 'Moradia (aluguel, condomínio, IPTU)' },
  { valor: 'saude', rotulo: 'Saúde (plano, farmácia)' },
  { valor: 'outros', rotulo: 'Outros' },
];

export const rotuloCategoria = (c: Categoria) =>
  CATEGORIAS.find((x) => x.valor === c)?.rotulo.split(' (')[0] ?? 'Outros';

export type Fatura = {
  id: string;
  descricao: string;
  categoria: Categoria;
  /** O banco devolve `numeric` como texto ou número: o app guarda em centavos. */
  valor: number | string;
  vencimento: string;
  recorrente: boolean;
  pago_em: string | null;
};

/** RN-72: vence em até 5 dias conta como urgente. */
export const DIAS_URGENTE = 5;

export type Situacao = 'paga' | 'vencida' | 'urgente' | 'a_pagar';

export function situacao(f: Fatura, hoje: string): Situacao {
  if (f.pago_em) return 'paga';
  const faltam = diasEntre(hoje, f.vencimento);
  if (faltam < 0) return 'vencida';
  return faltam <= DIAS_URGENTE ? 'urgente' : 'a_pagar';
}

/** "Venceu em 05/12", "Vence hoje", "Vence amanhã", "Vence em 3 dias (12/12)", "Vence em 20/01". */
export function textoVencimento(f: Fatura, hoje: string): string {
  if (f.pago_em) return `Paga. Vencia em ${curta(f.vencimento)}`;
  const faltam = diasEntre(hoje, f.vencimento);
  if (faltam < 0) return `Venceu em ${curta(f.vencimento)}`;
  if (faltam === 0) return 'Vence hoje';
  if (faltam === 1) return 'Vence amanhã';
  if (faltam <= DIAS_URGENTE) return `Vence em ${faltam} dias (${curta(f.vencimento)})`;
  return `Vence em ${curta(f.vencimento)}`;
}

/** Valor do banco ("150.75" ou 150.75) em centavos, sem conta com ponto flutuante. */
export function centavos(valor: number | string): number {
  const [inteiro, decimal = ''] = String(valor).split('.');
  return Number(inteiro) * 100 + Number(decimal.padEnd(2, '0').slice(0, 2));
}

/** 15075 vira "R$ 150,75"; 123456 vira "R$ 1.234,56". */
export function reais(emCentavos: number): string {
  const inteiro = Math.floor(emCentavos / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `R$ ${inteiro},${String(emCentavos % 100).padStart(2, '0')}`;
}

/** Texto digitado ("150,75", "1.234,5", "80") em centavos; `null` se não for valor. */
export function lerReais(texto: string): number | null {
  const limpo = texto.replace(/[R$\s.]/g, '');
  if (!/^\d+(,\d{1,2})?$/.test(limpo)) return null;
  const [inteiro, decimal = ''] = limpo.split(',');
  const total = Number(inteiro) * 100 + Number(decimal.padEnd(2, '0'));
  return total > 0 && total < 100_000_000 ? total : null;
}

/** Centavos no formato que o `numeric(10,2)` aceita. */
export const paraBanco = (emCentavos: number) =>
  `${Math.floor(emCentavos / 100)}.${String(emCentavos % 100).padStart(2, '0')}`;

export type Ordem = 'urgencia' | 'categoria';

export type Organizadas = {
  urgentes: Fatura[];
  demais: { titulo: string | null; faturas: Fatura[] }[];
  pagas: Fatura[];
};

const porVencimento = (a: Fatura, b: Fatura) =>
  a.vencimento.localeCompare(b.vencimento) || a.descricao.localeCompare(b.descricao);

/** RN-72: urgentes no topo; as demais por data ou agrupadas por categoria; pagas do mês no fim. */
export function organizar(faturas: Fatura[], hoje: string, ordem: Ordem): Organizadas {
  const abertas = faturas.filter((f) => !f.pago_em).sort(porVencimento);
  const urgentes = abertas.filter((f) => situacao(f, hoje) !== 'a_pagar');
  const resto = abertas.filter((f) => situacao(f, hoje) === 'a_pagar');
  const mes = hoje.slice(0, 7);
  const pagas = faturas
    .filter((f) => f.pago_em && f.vencimento.slice(0, 7) === mes)
    .sort(porVencimento);

  if (ordem === 'urgencia') return { urgentes, demais: [{ titulo: null, faturas: resto }], pagas };

  const demais = CATEGORIAS.map(({ valor }) => ({
    titulo: rotuloCategoria(valor),
    faturas: resto.filter((f) => f.categoria === valor),
  })).filter((g) => g.faturas.length);
  return { urgentes, demais, pagas };
}

export const LEGENDA_PAGAMENTOS = {
  vencida: { cor: cores.perigo, texto: 'Vencida' },
  a_pagar: { cor: cores.amarelo, contorno: modulos.duvidas.cor, texto: 'A pagar' },
  paga: { cor: cores.sucesso, texto: 'Paga' },
} as const satisfies Record<string, Marca>;

/** Marcas do calendário de pagamentos, uma por situação em cada dia. */
export function marcasDePagamento(faturas: Fatura[], hoje: string): Record<string, Marca[]> {
  const marcas: Record<string, Marca[]> = {};
  for (const f of faturas) {
    const s = situacao(f, hoje);
    const marca = LEGENDA_PAGAMENTOS[s === 'urgente' ? 'a_pagar' : s];
    const lista = (marcas[f.vencimento] ??= []);
    if (!lista.includes(marca)) lista.push(marca);
  }
  return marcas;
}
