import {
  centavos,
  lerReais,
  marcasDePagamento,
  organizar,
  paraBanco,
  reais,
  situacao,
  textoVencimento,
  type Fatura,
} from '@/features/contas/organizar';

const HOJE = '2026-12-09';

const conta = (parte: Partial<Fatura>): Fatura => ({
  id: parte.descricao ?? 'x',
  descricao: 'Conta',
  categoria: 'outros',
  valor: '100.00',
  vencimento: '2026-12-20',
  recorrente: false,
  codigo_pagamento: null,
  pago_em: null,
  ...parte,
});

describe('organizar contas', () => {
  it.each([
    ['2026-12-05', 'vencida', 'Venceu em 05/12'],
    ['2026-12-09', 'urgente', 'Vence hoje'],
    ['2026-12-10', 'urgente', 'Vence amanhã'],
    ['2026-12-14', 'urgente', 'Vence em 5 dias (14/12)'],
    ['2026-12-15', 'a_pagar', 'Vence em 15/12'],
  ])('conta de %s é %s', (vencimento, esperada, texto) => {
    const f = conta({ vencimento });
    expect(situacao(f, HOJE)).toBe(esperada);
    expect(textoVencimento(f, HOJE)).toBe(texto);
  });

  it('põe vencidas e urgentes no topo, em ordem de data', () => {
    const r = organizar(
      [
        conta({ descricao: 'Água', vencimento: '2026-12-30' }),
        conta({ descricao: 'Luz', vencimento: '2026-12-11' }),
        conta({ descricao: 'Gás', vencimento: '2026-12-01' }),
      ],
      HOJE,
      'urgencia',
    );
    expect(r.urgentes.map((f) => f.descricao)).toEqual(['Gás', 'Luz']);
    expect(r.demais[0].faturas.map((f) => f.descricao)).toEqual(['Água']);
  });

  it('agrupa as demais por categoria, na ordem da lista de categorias', () => {
    const r = organizar(
      [
        conta({ descricao: 'Internet', categoria: 'telefone_internet', vencimento: '2027-01-05' }),
        conta({ descricao: 'Luz', categoria: 'luz', vencimento: '2027-01-10' }),
        conta({ descricao: 'Celular', categoria: 'telefone_internet', vencimento: '2026-12-28' }),
      ],
      HOJE,
      'categoria',
    );
    expect(r.demais.map((g) => g.titulo)).toEqual(['Luz', 'Telefone e internet']);
    expect(r.demais[1].faturas.map((f) => f.descricao)).toEqual(['Celular', 'Internet']);
  });

  it('mostra só as pagas com vencimento neste mês', () => {
    const r = organizar(
      [
        conta({ descricao: 'Paga agora', pago_em: '2026-12-02T10:00:00Z', vencimento: '2026-12-05' }),
        conta({ descricao: 'Paga antes', pago_em: '2026-11-02T10:00:00Z', vencimento: '2026-11-05' }),
      ],
      HOJE,
      'urgencia',
    );
    expect(r.pagas.map((f) => f.descricao)).toEqual(['Paga agora']);
  });

  it('marca o calendário por situação', () => {
    const marcas = marcasDePagamento(
      [
        conta({ vencimento: '2026-12-05' }),
        conta({ vencimento: '2026-12-05', pago_em: '2026-12-04T10:00:00Z' }),
        conta({ vencimento: '2026-12-11' }),
      ],
      HOJE,
    );
    expect(marcas['2026-12-05'].map((m) => m.texto)).toEqual(['Vencida', 'Paga']);
    expect(marcas['2026-12-11'].map((m) => m.texto)).toEqual(['A pagar']);
  });
});

describe('dinheiro em centavos', () => {
  it('lê o valor do banco sem ponto flutuante', () => {
    expect(centavos('150.75')).toBe(15075);
    expect(centavos('80.5')).toBe(8050);
    expect(centavos(12)).toBe(1200);
  });

  it('escreve em reais', () => {
    expect(reais(15075)).toBe('R$ 150,75');
    expect(reais(123456)).toBe('R$ 1.234,56');
    expect(reais(5)).toBe('R$ 0,05');
  });

  it.each([
    ['150,75', 15075],
    ['1.234,5', 123450],
    ['R$ 80', 8000],
    ['0', null],
    ['12,345', null],
    ['abc', null],
  ])('lê "%s" digitado', (texto, esperado) => {
    expect(lerReais(texto)).toBe(esperado);
  });

  it('manda ao banco com duas casas', () => {
    expect(paraBanco(8050)).toBe('80.50');
  });
});
