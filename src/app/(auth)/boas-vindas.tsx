import { router } from 'expo-router';

import { BotaoGrande } from '@/components/BotaoGrande';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { useCadastro } from '@/features/cadastro/CadastroContext';
import type { Papel } from '@/features/sessao/destino';

export default function BoasVindas() {
  const { mudar } = useCadastro();

  const comecar = (papel: Papel) => {
    mudar({ papel, passo: 'nome' });
    router.push('/cadastro');
  };

  return (
    <Tela titulo="Aconchego">
      <Texto>Bem-vindo. Quem vai usar o aplicativo neste celular?</Texto>
      <BotaoGrande label="Sou eu quem vai usar" onPress={() => comecar('idoso')} />
      <BotaoGrande label="Vou cuidar de alguém" onPress={() => comecar('responsavel')} />
      <BotaoGrande label="Já tenho conta" variante="secundario" onPress={() => router.push('/entrar')} />
      {__DEV__ ? (
        <BotaoGrande
          label="Ver componentes"
          variante="secundario"
          onPress={() => router.push('/amostra')}
        />
      ) : null}
    </Tela>
  );
}
