import { Stack } from 'expo-router';

import { TamanhoFonteProvider } from '@/features/preferencias/TamanhoFonteContext';

export default function RootLayout() {
  return (
    <TamanhoFonteProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </TamanhoFonteProvider>
  );
}
