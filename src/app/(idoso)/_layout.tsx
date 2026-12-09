import { Stack } from 'expo-router';

import { useSessao } from '@/features/sessao/SessaoProvider';
import { useTrava } from '@/features/trava/TravaProvider';
import { ModalAceite } from '@/features/vinculo/ModalAceite';
import { usePedidosPendentes } from '@/features/vinculo/usePedidosPendentes';

export default function Layout() {
  const { sessao } = useSessao();
  const { liberado } = useTrava();
  const { pedidos, responder, erro, enviando } = usePedidosPendentes(sessao?.user.id ?? null);

  return (
    <>
      <Stack screenOptions={{ headerShown: false }} />
      {/* Com o app travado, ninguém aceita pedido sem digital ou PIN. */}
      <ModalAceite
        pedido={liberado ? (pedidos[0] ?? null) : null}
        erro={erro}
        enviando={enviando}
        aoResponder={(id, aceitar) => void responder(id, aceitar)}
      />
    </>
  );
}
