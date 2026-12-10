import { formatarPin } from '@/features/vinculo/formatarPin';

describe('número de vínculo', () => {
  it('separa em dois grupos de 3, mantendo o zero à esquerda', () => {
    expect(formatarPin('012345')).toBe('012 345');
  });
});
