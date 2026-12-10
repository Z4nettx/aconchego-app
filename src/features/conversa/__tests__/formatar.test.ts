import { contarNaoLidas, quandoFoi } from '@/features/conversa/formatar';

describe('mensagens', () => {
  const agora = new Date(2026, 11, 9, 18, 0);

  it('escreve quando a mensagem foi mandada', () => {
    expect(quandoFoi(new Date(2026, 11, 9, 14, 5).toISOString(), agora)).toBe('14:05');
    expect(quandoFoi(new Date(2026, 11, 8, 9, 0).toISOString(), agora)).toBe('ontem, 09:00');
    expect(quandoFoi(new Date(2026, 10, 30, 7, 30).toISOString(), agora)).toBe('30/11, 07:30');
  });

  it('conta só as não lidas que o outro mandou', () => {
    const lista = [
      { vinculo_id: 'a', autor_id: 'outro', lida_em: null },
      { vinculo_id: 'a', autor_id: 'outro', lida_em: '2026-12-09' },
      { vinculo_id: 'a', autor_id: 'eu', lida_em: null },
      { vinculo_id: 'b', autor_id: 'outro', lida_em: null },
      { vinculo_id: 'b', autor_id: 'outro', lida_em: null },
    ];
    expect(contarNaoLidas(lista, 'eu')).toEqual({ a: 1, b: 2 });
  });
});
