import {
  categoriaFalada,
  dataFalada,
  diasDaSemanaFalados,
  duracaoFalada,
  entenderFraseConta,
  entenderFraseRemedio,
  horariosFalados,
  numeroFalado,
  simOuNao,
  tipoFalado,
  valorFalado,
} from '@/features/voz/entender';

describe('numeroFalado', () => {
  it.each([
    ['1', 1],
    ['um', 1],
    ['duas', 2],
    ['meio comprimido', 0.5],
    ['um e meio', 1.5],
    ['1,5', 1.5],
    ['vinte gotas', 20],
    ['cento e cinquenta', 150],
    ['mil e duzentos', 1200],
    ['nada', null],
  ])('%s', (texto, esperado) => expect(numeroFalado(texto)).toBe(esperado));
});

describe('tipoFalado', () => {
  it.each([
    ['um comprimido', 'comprimido'],
    ['uma cápsula', 'comprimido'],
    ['dez gotas', 'gotas'],
    ['uma medida de pó', 'po'],
    ['sachê', 'po'],
    ['xarope', null],
  ])('%s', (texto, esperado) => expect(tipoFalado(texto)).toBe(esperado));
});

describe('horariosFalados', () => {
  it.each([
    ['de manhã e à noite', ['08:00', '20:00']],
    ['às 8 e às 20', ['08:00', '20:00']],
    ['8h e 20h', ['08:00', '20:00']],
    ['às 8:30', ['08:30']],
    ['às oito e meia', ['08:30']],
    ['às 8 e meia', ['08:30']],
    ['8 da noite', ['20:00']],
    ['às três da tarde', ['15:00']],
    ['oito horas da manhã', ['08:00']],
    ['no almoço e antes de dormir', ['12:00', '22:00']],
    ['às 7 horas, ao meio-dia e às 19 horas', ['07:00', '12:00', '19:00']],
    ['quando eu quiser', []],
  ])('%s', (texto, esperado) => expect(horariosFalados(texto)).toEqual(esperado));
});

describe('simOuNao', () => {
  it.each([
    ['sim', true],
    ['todos os dias', true],
    ['não', false],
    ['não sei', false],
    ['talvez', null],
  ])('%s', (texto, esperado) => expect(simOuNao(texto)).toBe(esperado));
});

describe('duracaoFalada', () => {
  it.each([
    ['para sempre', { continuo: true }],
    ['uso contínuo', { continuo: true }],
    ['7 dias', { dias: 7 }],
    ['dez dias', { dias: 10 }],
    ['uma semana', { dias: 7 }],
    ['duas semanas', { dias: 14 }],
    ['um mês', { dias: 30 }],
    ['não sei', null],
  ])('%s', (texto, esperado) => expect(duracaoFalada(texto)).toEqual(esperado));
});

it('diasDaSemanaFalados', () => {
  expect(diasDaSemanaFalados('segunda, quarta e sexta')).toEqual([2, 4, 6]);
  expect(diasDaSemanaFalados('sábado e domingo')).toEqual([1, 7]);
});

describe('entenderFraseRemedio', () => {
  it('nome, mg, quantidade, tipo e horários', () => {
    expect(entenderFraseRemedio('Losartana de 50, um comprimido de manhã e um de noite')).toEqual({
      nome: 'Losartana',
      massa_mg: 50,
      quantidade: 1,
      tipo: 'comprimido',
      horarios: ['08:00', '20:00'],
    });
  });

  it('gotas com horas', () => {
    expect(entenderFraseRemedio('Dipirona 20 gotas às 8 e às 20 horas')).toEqual({
      nome: 'Dipirona',
      quantidade: 20,
      tipo: 'gotas',
      horarios: ['08:00', '20:00'],
    });
  });

  it('tira o enchimento do começo', () => {
    expect(entenderFraseRemedio('eu tomo metformina 500 mg depois do almoço')).toEqual({
      nome: 'Metformina',
      massa_mg: 500,
      horarios: ['12:00'],
    });
  });

  it('só o nome', () => {
    expect(entenderFraseRemedio('Omeprazol')).toEqual({ nome: 'Omeprazol' });
  });

  it('remédio inteiro: dias, duração e cuidado', () => {
    expect(
      entenderFraseRemedio('Amoxicilina, um comprimido às 8 e às 20, todos os dias, por 7 dias, depois de comer'),
    ).toEqual({
      nome: 'Amoxicilina',
      tipo: 'comprimido',
      quantidade: 1,
      horarios: ['08:00', '20:00'],
      dias: [1, 2, 3, 4, 5, 6, 7],
      duracao: { dias: 7 },
      cuidado: 'Depois de comer',
    });
  });

  it('jejum, dias da semana e para sempre', () => {
    expect(entenderFraseRemedio('Omeprazol em jejum às 7, segunda, quarta e sexta, para sempre')).toEqual({
      nome: 'Omeprazol',
      horarios: ['07:00'],
      dias: [2, 4, 6],
      duracao: { continuo: true },
      cuidado: 'Em jejum',
    });
  });

  it('duração não vira quantidade', () => {
    expect(entenderFraseRemedio('Dipirona por 3 dias às 8').quantidade).toBeUndefined();
  });

  it('nome com mais de uma palavra', () => {
    expect(entenderFraseRemedio('Ácido acetilsalicílico, meio comprimido no almoço')).toEqual({
      nome: 'Ácido acetilsalicílico',
      quantidade: 0.5,
      tipo: 'comprimido',
      horarios: ['12:00'],
    });
  });
});

describe('valorFalado', () => {
  it.each([
    ['R$ 150,75', 15075],
    ['150,75', 15075],
    ['1.250,00', 125000],
    ['150 reais e 75 centavos', 15075],
    ['cento e cinquenta reais', 15000],
    ['80 reais', 8000],
    ['oitenta', 8000],
    ['nada', null],
  ])('%s', (texto, esperado) => expect(valorFalado(texto)).toBe(esperado));
});

describe('dataFalada', () => {
  const hoje = '2026-12-13';
  it.each([
    ['hoje', '2026-12-13'],
    ['amanhã', '2026-12-14'],
    ['dia 20', '2026-12-20'],
    ['dia 10', '2027-01-10'],
    ['vence dia dez', '2027-01-10'],
    ['5 de janeiro', '2027-01-05'],
    ['25 de dezembro', '2026-12-25'],
    ['10/01', '2027-01-10'],
    ['dia 31', '2026-12-31'],
    ['qualquer dia', null],
  ])('%s', (texto, esperado) => expect(dataFalada(texto, hoje)).toBe(esperado));
});

it('categoriaFalada', () => {
  expect(categoriaFalada('conta de luz')).toBe('luz');
  expect(categoriaFalada('Internet da Vivo')).toBe('telefone_internet');
  expect(categoriaFalada('condomínio')).toBe('moradia');
  expect(categoriaFalada('presente')).toBeNull();
});

describe('entenderFraseConta', () => {
  it('frase completa', () => {
    expect(entenderFraseConta('Conta de luz, 150 reais, vence dia 20, todo mês', '2026-12-13')).toEqual({
      descricao: 'Conta de luz',
      categoria: 'luz',
      centavos: 15000,
      vencimento: '2026-12-20',
      recorrente: true,
    });
  });

  it('valor com centavos e data por extenso', () => {
    expect(entenderFraseConta('Internet R$ 99,90 dia 5 de janeiro', '2026-12-13')).toEqual({
      descricao: 'Internet',
      categoria: 'telefone_internet',
      centavos: 9990,
      vencimento: '2027-01-05',
    });
  });

  it('só o nome', () => {
    expect(entenderFraseConta('Aluguel', '2026-12-13')).toEqual({ descricao: 'Aluguel', categoria: 'moradia' });
  });
});
