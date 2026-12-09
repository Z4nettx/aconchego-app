import { router } from 'expo-router';

import { BotaoGrande } from '@/components/BotaoGrande';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';

// Tela provisória: substituída pelo redirecionamento de sessão na task 1.3.1.
// O botão para a amostra de componentes também sai nessa task.
export default function Inicio() {
  return (
    <Tela titulo="Aconchego">
      <Texto>Bem-vindo. Esta tela ainda é provisória.</Texto>
      <BotaoGrande label="Ver componentes" onPress={() => router.push('/amostra')} />
    </Tela>
  );
}
