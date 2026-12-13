import { CirclePause, CirclePlay } from 'lucide-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { Aviso } from '@/components/Aviso';
import { BotaoGrande } from '@/components/BotaoGrande';
import { ConfirmarAcao } from '@/components/ConfirmarAcao';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import type { Medicamento } from '@/features/remedios/agenda';
import { FormRemedio } from '@/features/remedios/FormRemedio';
import { alterarRemedio, buscarRemedio, mudarAtivo } from '@/features/remedios/salvar';

export default function AlterarRemedio() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [remedio, setRemedio] = useState<Medicamento | null | undefined>(undefined);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [parando, setParando] = useState(false);

  useEffect(() => {
    void buscarRemedio(id).then(({ remedio: r, erro: falha }) => {
      setRemedio(r);
      setErro(falha);
    });
  }, [id]);

  if (remedio === undefined) return <Tela titulo="Remédio">{<Texto suave>Carregando...</Texto>}</Tela>;
  if (remedio === null) {
    return (
      <Tela titulo="Remédio">
        <Aviso texto={erro ?? 'Não encontramos este remédio.'} />
        <BotaoGrande label="Voltar" onPress={() => router.back()} />
      </Tela>
    );
  }

  const trocarAtivo = async () => {
    setParando(false);
    const { erro: falha } = await mudarAtivo(remedio.id, !remedio.ativo);
    if (falha) return setErro(falha);
    router.back();
  };

  return (
    <Tela titulo="Alterar remédio" aoVoltar={() => router.back()}>
      <FormRemedio
        inicio={remedio.inicio}
        inicial={remedio}
        enviando={enviando}
        erro={erro}
        aoCancelar={() => router.back()}
        aoSalvar={async (valores) => {
          setEnviando(true);
          const { erro: falha } = await alterarRemedio(remedio.id, valores);
          setEnviando(false);
          if (falha) return setErro(falha);
          router.back();
        }}
      />
      {remedio.ativo ? (
        <BotaoGrande Icone={CirclePause} label="Parar este remédio" variante="perigo" onPress={() => setParando(true)} />
      ) : (
        <BotaoGrande Icone={CirclePlay} label="Voltar a tomar este remédio" onPress={() => void trocarAtivo()} />
      )}
      <ConfirmarAcao
        visivel={parando}
        titulo={`Parar ${remedio.nome}?`}
        mensagem="Ele sai da lista de hoje. Você pode voltar a tomar depois."
        rotuloConfirmar="Sim, parar"
        perigosa
        onConfirmar={() => void trocarAtivo()}
        onCancelar={() => setParando(false)}
      />
    </Tela>
  );
}
