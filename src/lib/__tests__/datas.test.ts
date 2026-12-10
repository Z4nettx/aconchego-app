import {
  diaDaSemana,
  diasEntre,
  gradeDoMes,
  mudarMes,
  porExtenso,
  somarDias,
  tituloDoMes,
} from '@/lib/datas';

describe('datas', () => {
  it('escreve o dia por extenso', () => {
    expect(porExtenso('2026-12-09')).toBe('quarta-feira, 9 de dezembro');
  });

  it('numera o dia da semana com 1 = domingo', () => {
    expect(diaDaSemana('2026-12-06')).toBe(1);
    expect(diaDaSemana('2026-12-12')).toBe(7);
  });

  it('soma dias atravessando o mês e o ano', () => {
    expect(somarDias('2026-12-30', 3)).toBe('2027-01-02');
    expect(diasEntre('2026-12-30', '2027-01-02')).toBe(3);
    expect(diasEntre('2027-01-02', '2026-12-30')).toBe(-3);
  });

  it('muda de mês atravessando o ano', () => {
    expect(mudarMes({ ano: 2026, mes: 12 }, 1)).toEqual({ ano: 2027, mes: 1 });
    expect(mudarMes({ ano: 2027, mes: 1 }, -1)).toEqual({ ano: 2026, mes: 12 });
    expect(tituloDoMes({ ano: 2027, mes: 3 })).toBe('Março de 2027');
  });

  it('monta a grade de fevereiro de ano bissexto em semanas completas', () => {
    const grade = gradeDoMes({ ano: 2028, mes: 2 });
    expect(grade.length % 7).toBe(0);
    // 01/02/2028 é terça-feira: duas casas vazias antes.
    expect(grade.slice(0, 3)).toEqual([null, null, '2028-02-01']);
    expect(grade.filter(Boolean)).toHaveLength(29);
  });
});
