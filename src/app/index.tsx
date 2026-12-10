import { Redirect } from 'expo-router';

import { useDestino } from '@/features/sessao/useDestino';

/** Rota "/": não tem conteúdo, só leva cada pessoa para a sua área. */
export default function Entrada() {
  const destino = useDestino();
  return destino ? <Redirect href={destino.rota} /> : null;
}
