import { BotaoGrande } from '@/components/BotaoGrande';
import { useTrava } from '@/features/trava/TravaProvider';

/** Volta para a tela de entrada. Vai para Configurações na task 1.4.2. */
export function BotaoSair() {
  const { sair } = useTrava();
  return <BotaoGrande label="Sair" variante="secundario" onPress={sair} />;
}
