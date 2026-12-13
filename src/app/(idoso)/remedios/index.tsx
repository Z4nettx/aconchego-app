import { router } from 'expo-router';
import { CalendarDays, ListChecks } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/Aviso';
import { CartaoParte } from '@/components/CartaoParte';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { TituloSecao } from '@/components/TituloSecao';
import { dosesDoDia } from '@/features/remedios/agenda';
import {
  BotaoAdicionarRemedio,
  CartaoDoseHoje,
  PortaoSaude,
  useAcoesRemedio,
} from '@/features/remedios/Partes';
import { useSaude } from '@/features/remedios/useSaude';
import { useSessao } from '@/features/sessao/SessaoProvider';
import { hojeIso, porExtenso } from '@/lib/datas';
import { espaco, modulos } from '@/theme/tokens';

const { cor: COR } = modulos.remedios;

// RN-68 e RN-69: os remédios de hoje primeiro; as outras partes em cartões grandes abaixo.
export default function Remedios() {
  const idosoId = useSessao().sessao?.user.id ?? null;
  const saude = useSaude(idosoId);
  const hoje = hojeIso();
  const acoes = useAcoesRemedio(hoje, saude.recarregar);

  return (
    <>
      <Tela
        titulo="Remédios"
        subtitulo="Aqui estão os remédios de hoje. Para ver todos os seus remédios ou as consultas, toque nos cartões grandes no fim da tela."
        aoVoltar={() => router.back()}
      >
        <View style={styles.hoje}>
          <CalendarDays size={24} color={COR} />
          <Texto variante="destaque" style={[styles.flex, { color: COR }]}>
            Hoje é {porExtenso(hoje)}
          </Texto>
        </View>
        <Aviso texto={acoes.erro} />
        <PortaoSaude saude={saude}>
          {(dados) => {
            const doses = dosesDoDia(dados.medicamentos, hoje);
            return (
              <>
                <TituloSecao titulo="Remédios de hoje" />
                <BotaoAdicionarRemedio />
                {doses.length === 0 ? <Texto suave>Nenhum remédio para tomar hoje.</Texto> : null}
                {doses.map(({ hora, medicamento: m }) => (
                  <CartaoDoseHoje
                    key={`${m.id}-${hora}`}
                    hora={hora}
                    m={m}
                    aoAbrir={acoes.abrir}
                    aoExcluir={acoes.excluir}
                  />
                ))}
              </>
            );
          }}
        </PortaoSaude>

        <TituloSecao titulo="Outras partes de Remédios" />
        <CartaoParte
          titulo="Todos os meus remédios"
          descricao="Os que você toma, os que vão começar, os que já terminaram e os parados."
          Icone={ListChecks}
          onPress={() => router.push('/remedios/todos')}
        />
        <CartaoParte
          titulo="Calendário e Consultas"
          descricao="Veja os dias no calendário e adicione as suas consultas."
          Icone={CalendarDays}
          onPress={() => router.push('/remedios/calendario')}
        />
      </Tela>
      {acoes.janelas}
    </>
  );
}

const styles = StyleSheet.create({
  hoje: { flexDirection: 'row', alignItems: 'center', gap: espaco.pequeno },
  flex: { flex: 1 },
});
