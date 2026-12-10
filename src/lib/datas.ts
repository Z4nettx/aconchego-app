// Datas em texto 'AAAA-MM-DD', no horário do aparelho. Nomes em português por tabela
// própria, sem depender do suporte de Intl do Hermes.

export const NOMES_DIA = [
  'domingo',
  'segunda-feira',
  'terça-feira',
  'quarta-feira',
  'quinta-feira',
  'sexta-feira',
  'sábado',
] as const;

/** Letras do cabeçalho do calendário, de domingo a sábado. */
export const INICIAIS_DIA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'] as const;

/** Rótulos dos botões de dia da semana, na ordem do banco (1 = domingo). */
export const DIAS_CURTOS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const;

export const NOMES_MES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
] as const;

const dois = (n: number) => String(n).padStart(2, '0');

export function paraIso(data: Date): string {
  return `${data.getFullYear()}-${dois(data.getMonth() + 1)}-${dois(data.getDate())}`;
}

/** Meio-dia evita que horário de verão empurre a data para o dia vizinho. */
export function deIso(iso: string): Date {
  const [ano, mes, dia] = iso.split('-').map(Number);
  return new Date(ano, mes - 1, dia, 12);
}

export const hojeIso = (agora: Date = new Date()) => paraIso(agora);

export function somarDias(iso: string, dias: number): string {
  const data = deIso(iso);
  data.setDate(data.getDate() + dias);
  return paraIso(data);
}

/** Dias de `de` até `ate` (negativo quando `ate` vem antes). */
export function diasEntre(de: string, ate: string): number {
  return Math.round((deIso(ate).getTime() - deIso(de).getTime()) / 86_400_000);
}

/** 1 = domingo ... 7 = sábado, como no banco e no expo-notifications. */
export const diaDaSemana = (iso: string) => deIso(iso).getDay() + 1;

/** "quarta-feira, 9 de dezembro" */
export function porExtenso(iso: string): string {
  const data = deIso(iso);
  return `${NOMES_DIA[data.getDay()]}, ${data.getDate()} de ${NOMES_MES[data.getMonth()]}`;
}

/** "09/12" */
export function curta(iso: string): string {
  const [, mes, dia] = iso.split('-');
  return `${dia}/${mes}`;
}

/** "09/12/2026" */
export function completa(iso: string): string {
  const [ano, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${ano}`;
}

export type Mes = { ano: number; mes: number }; // mes de 1 a 12

export const mesDe = (iso: string): Mes => {
  const [ano, mes] = iso.split('-').map(Number);
  return { ano, mes };
};

export function mudarMes({ ano, mes }: Mes, delta: number): Mes {
  const indice = ano * 12 + (mes - 1) + delta;
  return { ano: Math.floor(indice / 12), mes: (indice % 12) + 1 };
}

export const tituloDoMes = ({ ano, mes }: Mes) => {
  const nome = NOMES_MES[mes - 1];
  return `${nome[0].toUpperCase()}${nome.slice(1)} de ${ano}`;
};

/**
 * Casas da grade do mês, de domingo a sábado, em semanas completas.
 * `null` é casa vazia antes do dia 1 ou depois do último dia.
 */
export function gradeDoMes({ ano, mes }: Mes): (string | null)[] {
  const primeiro = new Date(ano, mes - 1, 1, 12).getDay();
  const total = new Date(ano, mes, 0, 12).getDate();
  const casas: (string | null)[] = Array(primeiro).fill(null);
  for (let dia = 1; dia <= total; dia++) casas.push(`${ano}-${dois(mes)}-${dois(dia)}`);
  while (casas.length % 7) casas.push(null);
  return casas;
}

/** "08:00:00" do banco vira "08:00". */
export const horaCurta = (hora: string) => hora.slice(0, 5);
