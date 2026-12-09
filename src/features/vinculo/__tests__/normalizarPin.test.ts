import { normalizarPin } from '@/features/vinculo/normalizarPin';

describe('normalizarPin', () => {
  it('tira espaços, traços e letras, mantendo o zero à esquerda', () => {
    expect(normalizarPin(' 012 345 ')).toBe('012345');
    expect(normalizarPin('01-23a45')).toBe('012345');
  });

  it('fica com no máximo 6 números', () => {
    expect(normalizarPin('12345678')).toBe('123456');
  });
});
