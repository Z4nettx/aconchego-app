import { router } from 'expo-router';

import { BotaoGrande } from '@/components/BotaoGrande';
import { useSessao } from '@/features/sessao/SessaoProvider';
import { supabase } from '@/lib/supabase';

import { useCadastro } from './CadastroContext';

/** Saída do cadastro para quem quer entrar em outra conta. */
export function OutraConta() {
  const { sessao } = useSessao();
  const { limpar } = useCadastro();

  if (!sessao) {
    return (
      <BotaoGrande label="Já tenho conta" variante="secundario" onPress={() => router.push('/entrar')} />
    );
  }

  // Já entrou numa conta sem cadastro terminado: sai dela só neste aparelho.
  const sair = async () => {
    limpar();
    await supabase.auth.signOut({ scope: 'local' });
  };

  return <BotaoGrande label="Usar outra conta" variante="secundario" onPress={() => void sair()} />;
}
