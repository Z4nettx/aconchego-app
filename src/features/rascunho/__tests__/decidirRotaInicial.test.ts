import { decidirRotaInicial, type RotaSalva } from '@/features/rascunho/decidirRotaInicial';

const rota = (caminho: string, grupo: RotaSalva['grupo'] = 'idoso'): RotaSalva => ({
  caminho,
  grupo,
  parametros: {},
});

describe('decidirRotaInicial', () => {
  it('sem rota salva fica no início', () => {
    expect(decidirRotaInicial(null, 'idoso', false)).toBeNull();
  });

  it('reabre a rota válida do grupo', () => {
    expect(decidirRotaInicial(rota('/remedios'), 'idoso', false)).toEqual({
      pathname: '/remedios',
      params: {},
    });
  });

  it('ignora rota de outro grupo', () => {
    expect(decidirRotaInicial(rota('/remedios'), 'responsavel', false)).toBeNull();
    expect(decidirRotaInicial(rota('/cadastro', 'auth'), 'idoso', false)).toBeNull();
  });

  it.each(['/', '/_sitemap', 'sem-barra'])('nunca reabre %s', (caminho) => {
    expect(decidirRotaInicial(rota(caminho), 'idoso', true)).toBeNull();
  });

  it('tela de desenvolvimento só volta em desenvolvimento', () => {
    expect(decidirRotaInicial(rota('/amostra', null), 'auth', true)?.pathname).toBe('/amostra');
    expect(decidirRotaInicial(rota('/amostra', null), 'auth', false)).toBeNull();
  });

  it('descarta parâmetro que não é texto', () => {
    const salva = {
      ...rota('/remedio'),
      parametros: { id: '7', lista: ['a'], n: 3 } as unknown as Record<string, string>,
    };
    expect(decidirRotaInicial(salva, 'idoso', false)?.params).toEqual({ id: '7' });
  });
});
