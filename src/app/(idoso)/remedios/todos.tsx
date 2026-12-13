import { router } from 'expo-router';

import { Aviso } from '@/components/Aviso';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { TituloSecao } from '@/components/TituloSecao';
import { separarRemedios, type Medicamento } from '@/features/remedios/agenda';
import {
  BotaoAdicionarRemedio,
  CartaoRemedio,
  PortaoSaude,
  seloDeInicio,
  useAcoesRemedio,
} from '@/features/remedios/Partes';
import { useSaude } from '@/features/remedios/useSaude';
import { useSessao } from '@/features/sessao/SessaoProvider';
import { hojeIso } from '@/lib/datas';

type Grupo = {
  titulo: string;
  explicacao: string;
  remedios: Medicamento[];
  selo: (m: Medicamento) => string;
};

// RN-69: todos os remédios, separados em grupos com nome e explicação.
export default function TodosOsRemedios() {
  const idosoId = useSessao().sessao?.user.id ?? null;
  const saude = useSaude(idosoId);
  const hoje = hojeIso();
  const acoes = useAcoesRemedio(hoje, saude.recarregar);

  return (
    <>
      <Tela
        titulo="Todos os meus remédios"
        subtitulo="Toque num remédio para ver tudo sobre ele. Use o lápis para alterar e a lixeira para excluir. Para voltar, toque em Voltar, lá em cima."
        aoVoltar={() => router.back()}
      >
        <Aviso texto={acoes.erro} />
        <PortaoSaude saude={saude}>
          {(dados) => {
            const g = separarRemedios(dados.medicamentos, hoje);
            const grupos: Grupo[] = [
              {
                titulo: 'Em uso',
                explicacao: 'Remédios que você toma agora.',
                remedios: g.emUso,
                selo: () => 'Em uso',
              },
              {
                titulo: 'Vão começar',
                explicacao: 'Remédios que você ainda vai começar a tomar.',
                remedios: g.vaoComecar,
                selo: seloDeInicio,
              },
              {
                titulo: 'Já terminaram',
                explicacao: 'O período de tomar estes remédios acabou.',
                remedios: g.terminaram,
                selo: () => 'Já terminou',
              },
              {
                titulo: 'Parados',
                explicacao: 'Remédios que você parou de tomar. Abra um deles para voltar a tomar.',
                remedios: g.parados,
                selo: () => 'Parado',
              },
            ];
            return (
              <>
                <BotaoAdicionarRemedio />
                {dados.medicamentos.length === 0 ? (
                  <Texto suave>Você ainda não adicionou nenhum remédio.</Texto>
                ) : null}
                {grupos
                  .filter((grupo) => grupo.remedios.length)
                  .map((grupo) => (
                    <GrupoDeRemedios key={grupo.titulo} grupo={grupo} acoes={acoes} />
                  ))}
              </>
            );
          }}
        </PortaoSaude>
      </Tela>
      {acoes.janelas}
    </>
  );
}

function GrupoDeRemedios({
  grupo,
  acoes,
}: {
  grupo: Grupo;
  acoes: ReturnType<typeof useAcoesRemedio>;
}) {
  const n = grupo.remedios.length;
  return (
    <>
      <TituloSecao titulo={`${grupo.titulo} (${n})`} />
      <Texto variante="pequeno" suave>
        {grupo.explicacao}
      </Texto>
      {grupo.remedios.map((m) => (
        <CartaoRemedio key={m.id} m={m} selo={grupo.selo(m)} aoAbrir={acoes.abrir} aoExcluir={acoes.excluir} />
      ))}
    </>
  );
}
