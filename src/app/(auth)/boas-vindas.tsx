import { router } from 'expo-router';

import { BotaoGrande } from '@/components/BotaoGrande';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';

// Provisória: os botões de cadastro e de entrada chegam na task 1.3.2.
export default function BoasVindas() {
  return (
    <Tela titulo="Aconchego">
      <Texto>Bem-vindo. O cadastro e a entrada chegam em breve.</Texto>
      {__DEV__ ? (
        <BotaoGrande label="Ver componentes" onPress={() => router.push('/amostra')} />
      ) : null}
    </Tela>
  );
}
