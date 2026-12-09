import type { Marca } from '@/components/Calendario';
import { diaDaSemana, horaCurta } from '@/lib/datas';
import { cores } from '@/theme/tokens';

export type Medicamento = {
  id: string;
  idoso_id: string;
  nome: string;
  dosagem: string;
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
  consulta: { cor: cores.primaria, texto: 'Consulta' },
  inicio: { cor: cores.sucesso, texto: 'Começa um remédio' },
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
