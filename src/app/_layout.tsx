import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { TamanhoFonteProvider } from '@/features/preferencias/TamanhoFonteContext';

export default function RootLayout() {
  return (
    <TamanhoFonteProvider>
      {/* Fundo do app é claro: ícones escuros na barra de status (hora, bateria, sinal). */}
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }} />
    </TamanhoFonteProvider>
  );
}
