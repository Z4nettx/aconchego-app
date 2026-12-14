import {
  resumoDoDia,
  textoResumo,
  formatarMassa,
  textoDose,
  dosesDoDia,
  eventosDoDia,
  marcasDeSaude,
  textoDosDias,
  separarRemedios,
  juntar,
  horaFalada,
  type Consulta,
  type Medicamento,
} from '@/features/remedios/agenda';

const remedio = (parte: Partial<Medicamento>): Medicamento => ({
  id: 'm1',
  idoso_id: 'i1',
  nome: 'Losartana',
  tipo: 'comprimido',
  quantidade: '1.00',
  massa_mg: 50,
  dosagem: null,
  instrucoes: null,
  horarios: ['20:00:00', '08:00:00'],
  dias_semana: [1, 2, 3, 4, 5, 6, 7],
  inicio: '2026-12-01',
  fim: null,
  ativo: true,
  ...parte,
});

const consulta: Consulta = {
  id: 'c1',
  idoso_id: 'i1',
  data: '2026-12-20',
  hora: '14:30:00',
  com_quem: 'Cardiologista',
  local: null,
};

// 2026-12-09 é quarta-feira (4).
describe('agenda de saúde', () => {
  it('lista as doses de hoje em ordem de horário, entre remédios', () => {
    const doses = dosesDoDia(
      [remedio({}), remedio({ id: 'm2', nome: 'AAS', horarios: ['12:00:00'] })],
      '2026-12-09',
    );
    expect(doses.map((d) => `${d.hora} ${d.medicamento.nome}`)).toEqual([
      '08:00 Losartana',
      '12:00 AAS',
      '20:00 Losartana',
    ]);
  });

  it.each([
    ['parado', { ativo: false }],
    ['ainda não começou', { inicio: '2026-12-10' }],
    ['já terminou', { fim: '2026-12-08' }],
    ['fora dos dias da semana', { dias_semana: [2, 6] }],
  ])('não lista remédio %s', (_caso, parte) => {
    expect(dosesDoDia([remedio(parte)], '2026-12-09')).toEqual([]);
  });

  it('lista no último dia', () => {
    expect(dosesDoDia([remedio({ fim: '2026-12-09' })], '2026-12-09')).toHaveLength(2);
  });

  it('marca consultas, início e fim, sem repetir a mesma marca no dia', () => {
    const marcas = marcasDeSaude(
      [remedio({ fim: '2026-12-20' }), remedio({ id: 'm2', inicio: '2026-12-01' })],
      [consulta],
    );
    expect(marcas['2026-12-20'].map((m) => m.texto)).toEqual(['Consulta', 'Último dia de um remédio']);
    expect(marcas['2026-12-01']).toHaveLength(1);
  });

  it('lista o que há no dia escolhido', () => {
    const eventos = eventosDoDia([remedio({ fim: '2026-12-20' })], [consulta], '2026-12-20');
    expect(eventos.map((e) => e.tipo)).toEqual(['consulta', 'fim']);
  });

  it('escreve os dias da semana', () => {
    expect(textoDosDias([1, 2, 3, 4, 5, 6, 7])).toBe('Todos os dias');
    expect(textoDosDias([6, 2, 4])).toBe('Seg, Qua e Sex');
    expect(textoDosDias([1])).toBe('Dom');
  });

  it('converte mg em gramas a partir de 1000', () => {
    expect(formatarMassa(500)).toBe('500 mg');
    expect(formatarMassa(1000)).toBe('1 g');
    expect(formatarMassa(1500)).toBe('1,5 g');
  });

  it('escreve a dose conforme o tipo', () => {
    expect(textoDose(remedio({ quantidade: '2.00', massa_mg: 1000 }))).toBe('2 comprimidos de 1 g');
    expect(textoDose(remedio({ quantidade: '0.5', massa_mg: null }))).toBe('0,5 comprimido');
    expect(textoDose(remedio({ tipo: 'gotas', quantidade: 10, massa_mg: null }))).toBe('10 gotas');
    expect(textoDose(remedio({ tipo: 'po', quantidade: 1, massa_mg: null }))).toBe('1 medida');
    expect(textoDose(remedio({ tipo: null, quantidade: null, dosagem: '1 colher' }))).toBe('1 colher');
  });

  it('resume o dia com consultas e doses', () => {
    const consultas: Consulta[] = [
      { id: 'c2', idoso_id: 'i1', data: '2026-12-10', hora: '15:00:00', com_quem: 'Dentista', local: null },
      { id: 'c1', idoso_id: 'i1', data: '2026-12-10', hora: '09:00:00', com_quem: 'Cardiologista', local: null },
    ];
    const resumo = resumoDoDia([remedio({}), remedio({ id: 'm2', nome: 'B', horarios: ['12:00:00'] })], consultas, '2026-12-10');
    expect(resumo.consultas.map((c) => c.id)).toEqual(['c1', 'c2']);
    expect(resumo.doses.map((d) => d.hora)).toEqual(['08:00', '12:00', '20:00']);
    expect(resumo.remedios).toBe(2);
    expect(textoResumo(resumo)).toBe('2 consultas e 2 remédios');
    expect(textoResumo(resumoDoDia([], [], '2026-12-10'))).toBe('Nenhuma consulta e nenhum remédio');
  });
});

describe('separarRemedios', () => {
  it('põe cada remédio no grupo certo', () => {
    const lista = [
      remedio({ id: 'uso' }),
      remedio({ id: 'futuro', inicio: '2026-12-20' }),
      remedio({ id: 'fim', fim: '2026-12-05' }),
      remedio({ id: 'ultimo-dia', fim: '2026-12-10' }),
      remedio({ id: 'parado', ativo: false, inicio: '2026-12-20' }),
    ];
    const g = separarRemedios(lista, '2026-12-10');
    expect(g.emUso.map((m) => m.id)).toEqual(['uso', 'ultimo-dia']);
    expect(g.vaoComecar.map((m) => m.id)).toEqual(['futuro']);
    expect(g.terminaram.map((m) => m.id)).toEqual(['fim']);
    expect(g.parados.map((m) => m.id)).toEqual(['parado']);
  });
});

describe('juntar e horaFalada', () => {
  it('junta com vírgula e "e"', () => {
    expect(juntar([])).toBe('');
    expect(juntar(['8h'])).toBe('8h');
    expect(juntar(['8h', '12h', '20h'])).toBe('8h, 12h e 20h');
  });
  it('lê a hora', () => {
    expect(horaFalada('08:00')).toBe('8 horas');
    expect(horaFalada('01:00')).toBe('1 hora');
    expect(horaFalada('08:30')).toBe('8 e meia');
    expect(horaFalada('14:15')).toBe('14 horas e 15');
  });
});
