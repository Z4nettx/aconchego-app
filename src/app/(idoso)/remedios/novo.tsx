import { router } from 'expo-router';
import { useState } from 'react';

import { Tela } from '@/components/Tela';
import { AssistenteRemedio } from '@/features/remedios/AssistenteRemedio';
import { FormRemedio, type ValoresRemedio } from '@/features/remedios/FormRemedio';
import { criarRemedio } from '@/features/remedios/salvar';
import { useSessao } from '@/features/sessao/SessaoProvider';
import { hojeIso } from '@/lib/datas';

// RN-78: o remédio novo começa no passo a passo; quem preferir abre o formulário inteiro.
export default function NovoRemedio() {
  const idosoId = useSessao().sessao?.user.id ?? null;
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [formulario, setFormulario] = useState(false);
  const hoje = hojeIso();

  const salvar = async (valores: ValoresRemedio) => {
    if (!idosoId) return;
    setEnviando(true);
    const { erro: falha } = await criarRemedio(idosoId, hoje, valores);
    setEnviando(false);
    if (falha) return setErro(falha);
    router.back();
  };

  if (!formulario) {
    return (
      <AssistenteRemedio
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
    <Tela titulo="Novo remédio" aoVoltar={() => router.back()}>
      <FormRemedio
        inicio={hoje}
        enviando={enviando}
        erro={erro}
        aoCancelar={() => router.back()}
        aoSalvar={(v) => void salvar(v)}
      />
    </Tela>
  );
}
