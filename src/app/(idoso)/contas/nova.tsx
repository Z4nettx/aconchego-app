import { router } from 'expo-router';
import { useState } from 'react';

import { Tela } from '@/components/Tela';
import { FormFatura } from '@/features/contas/FormFatura';
import { criarFatura } from '@/features/contas/useFaturas';
import { useSessao } from '@/features/sessao/SessaoProvider';
import { hojeIso } from '@/lib/datas';

export default function NovaConta() {
  const idosoId = useSessao().sessao?.user.id ?? null;
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  return (
    <Tela titulo="Nova conta" aoVoltar={() => router.back()}>
      <FormFatura
        hoje={hojeIso()}
        enviando={enviando}
        erro={erro}
        aoCancelar={() => router.back()}
        aoSalvar={async (valores) => {
          if (!idosoId) return;
          setEnviando(true);
          const { erro: falha } = await criarFatura(idosoId, valores);
          setEnviando(false);
          if (falha) return setErro(falha);
          router.back();
        }}
      />
    </Tela>
  );
}
