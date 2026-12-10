import { router } from 'expo-router';
import { useState } from 'react';

import { criarPerfil } from '@/features/sessao/conta';
import { useSessao } from '@/features/sessao/SessaoProvider';

import { useCadastro } from './CadastroContext';

/** Cria o perfil no banco e leva ao passo seguinte. */
export function useConcluirCadastro() {
  const { dados, limpar } = useCadastro();
  const { recarregarPerfil } = useSessao();
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const concluir = async (aceitaSaude: boolean) => {
    if (!dados.papel) return router.replace('/cadastro');
    const { papel, nome } = dados;
    setEnviando(true);
    setErro(null);
    const resultado = await criarPerfil(papel, nome, aceitaSaude);
    setEnviando(false);
    if (resultado.erro) return setErro(resultado.erro);

    limpar();
    // O idoso ainda vê as permissões. Recarregar o perfil agora o levaria direto ao PIN.
    if (papel === 'idoso') router.replace('/idoso-notificacoes');
    else await recarregarPerfil();
  };

  return { concluir, erro, enviando };
}
