import type { Marca } from '@/components/Calendario';
import { diaDaSemana, horaCurta } from '@/lib/datas';
import { cores, modulos } from '@/theme/tokens';

export type TipoRemedio = 'comprimido' | 'gotas' | 'po';

export type Medicamento = {
  id: string;
  idoso_id: string;
  nome: string;
  tipo: TipoRemedio | null;
  /** Comprimidos, gotas ou medidas por dose. O banco pode devolver `numeric` como texto. */
  quantidade: number | string | null;
  massa_mg: number | null;
  /** Texto livre dos remédios cadastrados antes do tipo existir. */
  dosagem: string | null;
  instrucoes: string | null;
  horarios: string[];
  dias_semana: number[];
  inicio: string;
  fim: string | null;
  ativo: boolean;
};

export type Consulta = {
  id: string;
  idoso_id: string;
  data: string;
  hora: string;
  com_quem: string;
  local: string | null;
};

export const LEGENDA_SAUDE = {
  consulta: { cor: modulos.remedios.cor, texto: 'Consulta' },
  inicio: { cor: cores.azulInicio, texto: 'Começa um remédio' },
  fim: { cor: cores.textoSuave, texto: 'Último dia de um remédio' },
} as const satisfies Record<string, Marca>;

/** O remédio tem dose neste dia? Parado, antes do início, depois do fim ou fora dos dias: não. */
export function tomaNoDia(m: Medicamento, iso: string): boolean {
  return (
    m.ativo &&
    m.inicio <= iso &&
    (m.fim === null || m.fim >= iso) &&
    m.dias_semana.includes(diaDaSemana(iso))
  );
}

export type DoseDoDia = { hora: string; medicamento: Medicamento };

/** Doses do dia em ordem de horário (RN-69). */
export function dosesDoDia(medicamentos: Medicamento[], iso: string): DoseDoDia[] {
  return medicamentos
    .filter((m) => tomaNoDia(m, iso))
    .flatMap((m) => m.horarios.map((h) => ({ hora: horaCurta(h), medicamento: m })))
    .sort((a, b) => a.hora.localeCompare(b.hora) || a.medicamento.nome.localeCompare(b.medicamento.nome));
}

/** Marcas do calendário de saúde (RN-70): consultas, início e último dia de remédio. */
export function marcasDeSaude(
  medicamentos: Medicamento[],
  consultas: Consulta[],
): Record<string, Marca[]> {
  const marcas: Record<string, Marca[]> = {};
  const marcar = (iso: string, marca: Marca) => {
    const lista = (marcas[iso] ??= []);
    if (!lista.some((m) => m.texto === marca.texto)) lista.push(marca);
  };
  for (const c of consultas) marcar(c.data, LEGENDA_SAUDE.consulta);
  for (const m of medicamentos.filter((x) => x.ativo)) {
    marcar(m.inicio, LEGENDA_SAUDE.inicio);
    if (m.fim) marcar(m.fim, LEGENDA_SAUDE.fim);
  }
  return marcas;
}

export type EventoDoDia =
  | { tipo: 'consulta'; consulta: Consulta }
  | { tipo: 'inicio' | 'fim'; medicamento: Medicamento };

/** O que aparece ao tocar num dia do calendário. */
export function eventosDoDia(
  medicamentos: Medicamento[],
  consultas: Consulta[],
  iso: string,
): EventoDoDia[] {
  const doDia: EventoDoDia[] = consultas
    .filter((c) => c.data === iso)
    .sort((a, b) => a.hora.localeCompare(b.hora))
    .map((consulta) => ({ tipo: 'consulta', consulta }));
  for (const m of medicamentos.filter((x) => x.ativo)) {
    if (m.inicio === iso) doDia.push({ tipo: 'inicio', medicamento: m });
    if (m.fim === iso) doDia.push({ tipo: 'fim', medicamento: m });
  }
  return doDia;
}

/** "Todos os dias" ou "Seg, Qua e Sex". */
export function textoDosDias(dias: number[]): string {
  if (dias.length === 7) return 'Todos os dias';
  const nomes = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const lista = [...dias].sort().map((d) => nomes[d - 1]);
  return lista.length === 1 ? lista[0] : `${lista.slice(0, -1).join(', ')} e ${lista.at(-1)}`;
}

const numero = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',');

/** RN-13: abaixo de 1000 mg em mg; a partir de 1000 em gramas ("1 g", "1,5 g"). */
export function formatarMassa(mg: number): string {
  return mg < 1000 ? `${numero(mg)} mg` : `${numero(mg / 1000)} g`;
}

const UNIDADE: Record<TipoRemedio, [string, string]> = {
  comprimido: ['comprimido', 'comprimidos'],
  gotas: ['gota', 'gotas'],
  po: ['medida', 'medidas'],
};

/** "2 comprimidos de 500 mg", "10 gotas", "1 medida". O remédio antigo mostra o texto livre. */
export function textoDose(m: Pick<Medicamento, 'tipo' | 'quantidade' | 'massa_mg' | 'dosagem'>): string {
  if (!m.tipo || m.quantidade === null) return m.dosagem ?? '';
  const qtd = Number(m.quantidade);
  const [um, varios] = UNIDADE[m.tipo];
  const base = `${numero(qtd)} ${qtd > 1 ? varios : um}`;
  return m.tipo === 'comprimido' && m.massa_mg ? `${base} de ${formatarMassa(m.massa_mg)}` : base;
}

export const ROTULO_TIPO: Record<TipoRemedio, string> = {
  comprimido: 'Comprimido',
  gotas: 'Gotas',
  po: 'Pó',
};

/** Pergunta da quantidade conforme o tipo. */
export const PERGUNTA_QUANTIDADE: Record<TipoRemedio, string> = {
  comprimido: 'Quantos comprimidos por vez?',
  gotas: 'Quantas gotas por vez?',
  po: 'Quantas medidas por vez?',
};

export type ResumoDoDia = {
  consultas: Consulta[];
  doses: DoseDoDia[];
  /** Quantos remédios diferentes há para tomar no dia. */
  remedios: number;
};

/** O que um dia tem (RN-70): consultas por hora e cada dose com o horário. */
export function resumoDoDia(medicamentos: Medicamento[], consultas: Consulta[], iso: string): ResumoDoDia {
  const doses = dosesDoDia(medicamentos, iso);
  return {
    consultas: consultas.filter((c) => c.data === iso).sort((a, b) => a.hora.localeCompare(b.hora)),
    doses,
    remedios: new Set(doses.map((d) => d.medicamento.id)).size,
  };
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** "1 consulta e 2 remédios", "Nenhuma consulta e nenhum remédio". */
export function textoResumo({ consultas, remedios }: ResumoDoDia): string {
  const c = consultas.length ? plural(consultas.length, 'consulta', 'consultas') : 'Nenhuma consulta';
  const r = remedios ? plural(remedios, 'remédio', 'remédios') : 'nenhum remédio';
  return `${c} e ${r}`;
}

export type RemediosSeparados = {
  /** Ativos e dentro do período: os que a pessoa toma agora. */
  emUso: Medicamento[];
  /** Ativos com início depois de hoje. */
  vaoComecar: Medicamento[];
  /** Ativos com fim antes de hoje: o tratamento acabou. */
  terminaram: Medicamento[];
  /** Parados pela pessoa ou pelo cuidador. */
  parados: Medicamento[];
};

/** Separa a lista em grupos com nome, para "Todos os meus remédios". */
export function separarRemedios(medicamentos: Medicamento[], hoje: string): RemediosSeparados {
  const grupos: RemediosSeparados = { emUso: [], vaoComecar: [], terminaram: [], parados: [] };
  for (const m of medicamentos) {
    if (!m.ativo) grupos.parados.push(m);
    else if (m.inicio > hoje) grupos.vaoComecar.push(m);
    else if (m.fim && m.fim < hoje) grupos.terminaram.push(m);
    else grupos.emUso.push(m);
  }
  return grupos;
}

/** "a", "a e b", "a, b e c". */
export function juntar(itens: string[]): string {
  if (itens.length <= 1) return itens[0] ?? '';
  return `${itens.slice(0, -1).join(', ')} e ${itens[itens.length - 1]}`;
}

/** "08:00" vira "8 horas"; "08:30", "8 e meia"; "14:15", "14 horas e 15". Para ler em voz alta. */
export function horaFalada(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  if (m === 0) return `${h} ${h === 1 ? 'hora' : 'horas'}`;
  if (m === 30) return `${h} e meia`;
  return `${h} horas e ${m}`;
}
