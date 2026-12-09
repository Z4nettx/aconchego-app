import { conferir } from '@/features/vinculo/recusados';

const maria = { id: '1', nome: 'Maria' };
const memoria = { pendentes: [maria], recusados: [] };

describe('pedidos recusados', () => {
  it('avisa quando o pedido pendente some', () => {
    expect(conferir(memoria, [])).toEqual({ pendentes: [], recusados: [maria] });
  });

  it('não avisa quando o pedido foi aceito', () => {
    expect(conferir(memoria, [{ ...maria, status: 'ativo' }])).toEqual({
      pendentes: [],
      recusados: [],
    });
  });

  it('não repete o aviso', () => {
    expect(conferir({ pendentes: [maria], recusados: [maria] }, []).recusados).toEqual([maria]);
  });
});
