import { Stack } from 'expo-router';

import { CorDoModulo } from '@/theme/CorDoModulo';

export default function Layout() {
  return (
    <CorDoModulo modulo="contas">
      <Stack screenOptions={{ headerShown: false }} />
    </CorDoModulo>
  );
}
