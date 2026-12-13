import { Stack } from 'expo-router';

import { CorDoModulo } from '@/theme/CorDoModulo';

/**
 * RNF-08: as partes do módulo são o 2º nível abaixo do Início. Detalhes e formulários
 * abrem como janela por cima da parte, e fechar volta para ela, sem criar um 3º nível.
 */
const JANELA = { presentation: 'modal' } as const;

export default function Layout() {
  return (
    <CorDoModulo modulo="remedios">
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="novo" options={JANELA} />
        <Stack.Screen name="[id]" options={JANELA} />
        <Stack.Screen name="consulta/nova" options={JANELA} />
        <Stack.Screen name="consulta/[id]" options={JANELA} />
      </Stack>
    </CorDoModulo>
  );
}
