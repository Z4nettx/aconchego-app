import { Redirect } from 'expo-router';

import { BotaoGrande } from '@/components/BotaoGrande';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { useConcluirCadastro } from '@/features/cadastro/useConcluirCadastro';
import { useSessao } from '@/features/sessao/SessaoProvider';
import { cores } from '@/theme/tokens';

// RN-55: consentimento de dado de saúde em tela separada dos termos.
export default function ConsentimentoSaude() {
  const { sessao } = useSessao();
  const { concluir, erro, enviando } = useConcluirCadastro();

  if (!sessao) return <Redirect href="/cadastro" />;

  return (
    <Tela titulo="Dados de saúde">
      <Texto>Para lembrar você dos remédios, o Aconchego precisa guardar o nome do remédio, a dose, as instruções e se você tomou.</Texto>
      <Texto>Quem você aceitar como responsável vai poder ver essas informações.</Texto>
      <Texto>Se você não aceitar, a parte de remédios fica desligada. O resto do aplicativo funciona normalmente.</Texto>
      {erro ? <Texto accessibilityRole="alert" style={{ color: cores.perigo }}>{erro}</Texto> : null}
      <BotaoGrande label="Aceito" onPress={() => concluir(true)} desabilitado={enviando} />
      <BotaoGrande label="Agora não" variante="secundario" onPress={() => concluir(false)} desabilitado={enviando} />
    </Tela>
  );
}
