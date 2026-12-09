import { StatusBar } from 'expo-status-bar';

import { TamanhoFonteProvider } from '@/features/preferencias/TamanhoFonteContext';
import { Navegacao } from '@/features/sessao/Navegacao';
import { SessaoProvider } from '@/features/sessao/SessaoProvider';

export default function RootLayout() {
  return (
    <TamanhoFonteProvider>
      <SessaoProvider>
        {/* Fundo do app é claro: ícones escuros na barra de status (hora, bateria, sinal). */}
        <StatusBar style="dark" />
        <Navegacao />
      </SessaoProvider>
    </TamanhoFonteProvider>
  );
}
