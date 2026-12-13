import { Trash2 } from 'lucide-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { Aviso } from '@/components/Aviso';
import { BotaoGrande } from '@/components/BotaoGrande';
import { ConfirmarAcao } from '@/components/ConfirmarAcao';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import type { Consulta } from '@/features/remedios/agenda';
import { FormConsulta } from '@/features/remedios/FormConsulta';
import { alterarConsulta, buscarConsulta, excluirConsulta } from '@/features/remedios/salvar';
import { hojeIso } from '@/lib/datas';

export default function AlterarConsulta() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [consulta, setConsulta] = useState<Consulta | null | undefined>(undefined);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);

  useEffect(() => {
    void buscarConsulta(id).then(({ consulta: c, erro: falha }) => {
      setConsulta(c);
      setErro(falha);
    });
  }, [id]);

  if (consulta === undefined) return <Tela titulo="Consulta">{<Texto suave>Carregando...</Texto>}</Tela>;
  if (consulta === null) {
    return (
      <Tela titulo="Consulta">
        <Aviso texto={erro ?? 'Não encontramos esta consulta.'} />
        <BotaoGrande label="Voltar" onPress={() => router.back()} />
      </Tela>
    );
  }

  return (
    <Tela titulo="Alterar consulta" aoVoltar={() => router.back()}>
      <FormConsulta
        hoje={hojeIso()}
        inicial={consulta}
        enviando={enviando}
        erro={erro}
        aoCancelar={() => router.back()}
        aoSalvar={async (valores) => {
          setEnviando(true);
          const { erro: falha } = await alterarConsulta(consulta.id, valores);
          setEnviando(false);
          if (falha) return setErro(falha);
          router.back();
        }}
      />
      <BotaoGrande Icone={Trash2} label="Excluir esta consulta" variante="perigo" onPress={() => setExcluindo(true)} />
      <ConfirmarAcao
        visivel={excluindo}
        titulo="Excluir esta consulta?"
        mensagem={`Consulta com ${consulta.com_quem}. Isso não pode ser desfeito.`}
        rotuloConfirmar="Sim, excluir"
        perigosa
        onConfirmar={async () => {
          setExcluindo(false);
          const { erro: falha } = await excluirConsulta(consulta.id);
          if (falha) return setErro(falha);
          router.back();
        }}
        onCancelar={() => setExcluindo(false)}
      />
    </Tela>
  );
}
