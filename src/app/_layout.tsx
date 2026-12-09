import { StatusBar } from 'expo-status-bar';

import { TamanhoFonteProvider } from '@/features/preferencias/TamanhoFonteContext';
import { CadastroProvider } from '@/features/cadastro/CadastroContext';
import { Navegacao } from '@/features/sessao/Navegacao';
import { SessaoProvider } from '@/features/sessao/SessaoProvider';
import { TravaProvider } from '@/features/trava/TravaProvider';

export default function RootLayout() {
  return (
    <TamanhoFonteProvider>
      <SessaoProvider>
        {/* Fundo do app é claro: ícones escuros na barra de status (hora, bateria, sinal). */}
        <StatusBar style="dark" />
        <TravaProvider>
          <CadastroProvider>
            <Navegacao />
          </CadastroProvider>
        </TravaProvider>
      </SessaoProvider>
    </TamanhoFonteProvider>
  );
}
