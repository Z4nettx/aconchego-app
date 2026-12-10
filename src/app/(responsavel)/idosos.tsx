import { router } from 'expo-router';
import { MessageCircle } from 'lucide-react-native';
import { useEffect, useState } from 'react';

import { Aviso } from '@/components/Aviso';
import { BotaoGrande } from '@/components/BotaoGrande';
import { Cartao } from '@/components/Cartao';
import { Selo } from '@/components/Selo';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { useNaoLidas } from '@/features/conversa/useNaoLidas';
import { useSessao } from '@/features/sessao/SessaoProvider';
import { atualizarMemoria, dispensarAviso, type Item } from '@/features/vinculo/recusados';
import { useVinculos } from '@/features/vinculo/useVinculos';
import { cores } from '@/theme/tokens';

export default function Idosos() {
  const { sessao, perfil } = useSessao();
  const usuarioId = sessao?.user.id ?? null;
  const { vinculos, erro } = useVinculos(usuarioId, 'responsavel');
  const [recusados, setRecusados] = useState<Item[]>([]);
  const naoLidas = useNaoLidas(usuarioId);
  const primeiroNome = perfil?.nome.trim().split(/\s+/)[0];

  useEffect(() => {
    if (usuarioId && vinculos) void atualizarMemoria(usuarioId, vinculos).then(setRecusados);
  }, [usuarioId, vinculos]);

  return (
    <Tela
      titulo={primeiroNome ? `Olá, ${primeiroNome}` : 'Olá'}
      subtitulo="Aqui ficam as pessoas que você acompanha."
    >
      <Aviso texto={erro} />
      {recusados.map((item) => (
        <Cartao key={item.id}>
          <Texto variante="destaque">{item.nome} não aceitou o acompanhamento.</Texto>
          <BotaoGrande
            label="Entendi"
            variante="secundario"
            onPress={() => {
              if (usuarioId) void dispensarAviso(usuarioId, item.id).then(setRecusados);
            }}
          />
        </Cartao>
      ))}
      {vinculos === null && !erro ? <Texto suave>Carregando...</Texto> : null}
      {vinculos?.length === 0 ? (
        <Cartao>
          <Texto variante="destaque">Você ainda não acompanha ninguém</Texto>
          <Texto>
            Peça para a pessoa abrir o Aconchego. O número dela aparece na tela inicial. Toque em
            &quot;Vincular idoso&quot; e digite esse número.
          </Texto>
        </Cartao>
      ) : null}
      {vinculos?.map((vinculo) => (
        <Cartao key={vinculo.id}>
          <Texto variante="destaque">{vinculo.nome}</Texto>
          {vinculo.status === 'pendente' ? (
            <>
              <Selo texto="Aguardando o aceite" />
              <Texto suave>{vinculo.nome} precisa tocar em &quot;Sim&quot; no celular dela.</Texto>
            </>
          ) : (
            <>
              <Selo texto="Acompanhando a saúde" tom="sucesso" />
              <BotaoGrande
                label={
                  naoLidas[vinculo.id]
                    ? `Conversar (${naoLidas[vinculo.id]} ${naoLidas[vinculo.id] === 1 ? 'nova' : 'novas'})`
                    : 'Conversar'
                }
                icone={<MessageCircle size={22} color={cores.textoSobrePrimaria} />}
                onPress={() =>
                  router.push({ pathname: '/conversa/[id]', params: { id: vinculo.id, nome: vinculo.nome } })
                }
              />
            </>
          )}
        </Cartao>
      ))}
      <BotaoGrande label="Vincular idoso" onPress={() => router.push('/vincular')} />
      <BotaoGrande label="Configurações" variante="secundario" onPress={() => router.push('/ajustes')} />
    </Tela>
  );
}
