import { router } from 'expo-router';
import { useState } from 'react';

import { Tela } from '@/components/Tela';
import { FormRemedio } from '@/features/remedios/FormRemedio';
import { criarRemedio } from '@/features/remedios/salvar';
import { useSessao } from '@/features/sessao/SessaoProvider';
import { hojeIso } from '@/lib/datas';

export default function NovoRemedio() {
  const idosoId = useSessao().sessao?.user.id ?? null;
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const hoje = hojeIso();

  return (
    <Tela titulo="Novo remédio" aoVoltar={() => router.back()}>
      <FormRemedio
        inicio={hoje}
        enviando={enviando}
        erro={erro}
        aoCancelar={() => router.back()}
        aoSalvar={async (valores) => {
          if (!idosoId) return;
          setEnviando(true);
          const { erro: falha } = await criarRemedio(idosoId, hoje, valores);
          setEnviando(false);
          if (falha) return setErro(falha);
          router.back();
        }}
      />
    </Tela>
  );
}
