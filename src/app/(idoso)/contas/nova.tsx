import { router } from 'expo-router';
import { useState } from 'react';

import { Tela } from '@/components/Tela';
import { AssistenteConta } from '@/features/contas/AssistenteConta';
import { FormFatura } from '@/features/contas/FormFatura';
import { criarFatura, type ValoresFatura } from '@/features/contas/useFaturas';
import { useSessao } from '@/features/sessao/SessaoProvider';
import { hojeIso } from '@/lib/datas';

// RN-78: a conta nova começa no passo a passo; quem preferir abre o formulário inteiro.
export default function NovaConta() {
  const idosoId = useSessao().sessao?.user.id ?? null;
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [formulario, setFormulario] = useState(false);
  const hoje = hojeIso();

  const salvar = async (valores: ValoresFatura) => {
    if (!idosoId) return;
    setEnviando(true);
    const { erro: falha } = await criarFatura(idosoId, valores);
    setEnviando(false);
    if (falha) return setErro(falha);
    router.back();
  };

  if (!formulario) {
    return (
      <AssistenteConta
        hoje={hoje}
        enviando={enviando}
        erro={erro}
        aoSalvar={(v) => void salvar(v)}
        aoSair={() => router.back()}
        aoPreferirFormulario={() => setFormulario(true)}
      />
    );
  }

  return (
    <Tela titulo="Nova conta" aoVoltar={() => router.back()}>
      <FormFatura hoje={hoje} enviando={enviando} erro={erro} aoCancelar={() => router.back()} aoSalvar={(v) => void salvar(v)} />
    </Tela>
  );
}
