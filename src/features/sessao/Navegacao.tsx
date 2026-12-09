import { Stack } from 'expo-router';

import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';

import { useSessao } from './SessaoProvider';
import { useDestino } from './useDestino';

/**
 * Pilha raiz. Cada grupo de telas só existe para quem pode usá-lo (`Stack.Protected`),
 * então nem um link direto leva um idoso para a área do responsável. Quando a pessoa
 * entra ou sai, o Expo Router volta para a primeira rota disponível (`index`), que
 * redireciona.
 */
export function Navegacao() {
  const destino = useDestino();
  const { semInternet } = useSessao();

  if (!destino) {
    return (
      <Tela titulo="Aconchego">
        <Texto>{semInternet ? 'Sem internet. Tentando de novo...' : 'Carregando...'}</Texto>
      </Tela>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Protected guard={destino.grupo === 'auth'}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={destino.grupo === 'idoso'}>
        <Stack.Screen name="(idoso)" />
      </Stack.Protected>
      <Stack.Protected guard={destino.grupo === 'responsavel'}>
        <Stack.Screen name="(responsavel)" />
      </Stack.Protected>
      <Stack.Protected guard={__DEV__}>
        <Stack.Screen name="amostra" />
      </Stack.Protected>
    </Stack>
  );
}
