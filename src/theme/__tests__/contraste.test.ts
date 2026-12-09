import { razaoDeContraste } from '@/theme/contraste';
import { CONTRASTE_MINIMO, paresDeContraste } from '@/theme/tokens';

describe('razaoDeContraste', () => {
  it('dá 21 para preto sobre branco e 1 para cores iguais', () => {
    expect(razaoDeContraste('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(razaoDeContraste('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5);
  });

  it('não depende da ordem das cores', () => {
    expect(razaoDeContraste('#8A3B12', '#FFFFFF')).toBeCloseTo(
      razaoDeContraste('#FFFFFF', '#8A3B12'),
      10,
    );
  });
});

describe('paleta do app (RNF-03)', () => {
  it.each(paresDeContraste.map((par) => [par.nome, par.texto, par.fundo] as const))(
    '%s tem contraste de pelo menos 7:1',
    (_nome, texto, fundo) => {
      expect(razaoDeContraste(texto, fundo)).toBeGreaterThanOrEqual(CONTRASTE_MINIMO);
    },
  );
});
