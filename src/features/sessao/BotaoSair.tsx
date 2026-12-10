import { LogOut } from 'lucide-react-native';

import { BotaoGrande } from '@/components/BotaoGrande';
import { useTrava } from '@/features/trava/TravaProvider';
import { useCorDoModulo } from '@/theme/CorDoModulo';

/** Volta para a tela de entrada. */
export function BotaoSair() {
  const { sair } = useTrava();
  const { cor } = useCorDoModulo();
  return <BotaoGrande label="Sair" variante="secundario" icone={<LogOut size={24} color={cor} />} onPress={sair} />;
}
