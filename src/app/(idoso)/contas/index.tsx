import { router } from 'expo-router';
import { BookOpen, CalendarDays, ListChecks } from 'lucide-react-native';

import { CartaoParte } from '@/components/CartaoParte';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { TituloSecao } from '@/components/TituloSecao';
import { organizar, situacao } from '@/features/contas/organizar';
import { BotaoAdicionarConta, CartaoFatura, PortaoFaturas } from '@/features/contas/Partes';
import { useFaturas } from '@/features/contas/useFaturas';
import { useSessao } from '@/features/sessao/SessaoProvider';
import { hojeIso } from '@/lib/datas';
import { cores } from '@/theme/tokens';

// RN-72: a visão geral mostra só o que é urgente; o resto fica nas partes internas.
export default function Contas() {
  const idosoId = useSessao().sessao?.user.id ?? null;
  const contas = useFaturas(idosoId);
  const hoje = hojeIso();

  return (
    <Tela
      titulo="Contas e Faturas"
      subtitulo="Aqui estão as contas urgentes. Para ver todas as contas, o calendário ou como pagar, toque nos cartões grandes no fim da tela."
      aoVoltar={() => router.back()}
    >
      <TituloSecao titulo="Visão geral" />
      <BotaoAdicionarConta />
      <PortaoFaturas contas={contas}>
        {(faturas) => {
          const { urgentes } = organizar(faturas, hoje, 'urgencia');
          const atrasadas = urgentes.filter((f) => situacao(f, hoje) === 'vencida');
          const logo = urgentes.filter((f) => situacao(f, hoje) === 'urgente');
          return (
            <>
              {urgentes.length === 0 ? (
                <Texto suave>Nenhuma conta urgente. Nada venceu e nada vence nos próximos 5 dias.</Texto>
              ) : null}
              {atrasadas.length ? (
                <>
                  <TituloSecao titulo={`Atrasadas (${atrasadas.length})`} cor={cores.perigo} />
                  <Texto variante="pequeno" suave>
                    Estas contas já venceram. Pague o quanto antes.
                  </Texto>
                  {atrasadas.map((f) => (
                    <CartaoFatura key={f.id} fatura={f} hoje={hoje} />
                  ))}
                </>
              ) : null}
              {logo.length ? (
                <>
                  <TituloSecao titulo={`Vencem em até 5 dias (${logo.length})`} />
                  <Texto variante="pequeno" suave>
                    Estas contas vencem logo. Separe um tempo para pagar.
                  </Texto>
                  {logo.map((f) => (
                    <CartaoFatura key={f.id} fatura={f} hoje={hoje} />
                  ))}
                </>
              ) : null}
            </>
          );
        }}
      </PortaoFaturas>

      <TituloSecao titulo="Outras partes de Contas" />
      <CartaoParte
        titulo="Todas as contas"
        descricao="As contas a pagar, por data ou por tipo, e as já pagas do mês."
        Icone={ListChecks}
        onPress={() => router.push('/contas/todas')}
      />
      <CartaoParte
        titulo="Calendário de pagamentos"
        descricao="Veja no calendário os dias em que cada conta vence."
        Icone={CalendarDays}
        onPress={() => router.push('/contas/calendario')}
      />
      <CartaoParte
        titulo="Como pagar uma conta"
        descricao="Passo a passo para pagar pelo aplicativo do banco, sem cair em golpe."
        Icone={BookOpen}
        onPress={() => router.push('/contas/como-pagar')}
      />
    </Tela>
  );
}
