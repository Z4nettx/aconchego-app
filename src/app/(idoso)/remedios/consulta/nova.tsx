import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Tela } from '@/components/Tela';
import { FormConsulta } from '@/features/remedios/FormConsulta';
import { criarConsulta } from '@/features/remedios/salvar';
import { useSessao } from '@/features/sessao/SessaoProvider';
import { hojeIso } from '@/lib/datas';

export default function NovaConsulta() {
  const { data } = useLocalSearchParams<{ data?: string }>();
  const idosoId = useSessao().sessao?.user.id ?? null;
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  return (
    <Tela titulo="Nova consulta" aoVoltar={() => router.back()}>
      <FormConsulta
        hoje={hojeIso()}
        dataInicial={data && /^\d{4}-\d{2}-\d{2}$/.test(data) ? data : undefined}
        enviando={enviando}
        erro={erro}
        aoCancelar={() => router.back()}
        aoSalvar={async (valores) => {
          if (!idosoId) return;
          setEnviando(true);
          const { erro: falha } = await criarConsulta(idosoId, valores);
          setEnviando(false);
          if (falha) return setErro(falha);
          router.back();
        }}
      />
    </Tela>
  );
}
