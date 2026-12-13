import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Calendario } from '@/components/Calendario';
import { Cartao } from '@/components/Cartao';
import { Selo } from '@/components/Selo';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { TituloSecao } from '@/components/TituloSecao';
import {
  eventosDoDia,
  LEGENDA_SAUDE,
  marcasDeSaude,
  resumoDoDia,
  textoDose,
  textoResumo,
  type Consulta,
  type Medicamento,
} from '@/features/remedios/agenda';
import {
  BotaoAdicionarConsulta,
  CartaoConsulta,
  estilosRemedio,
  PortaoSaude,
  useAcoesRemedio,
} from '@/features/remedios/Partes';
import { useSaude } from '@/features/remedios/useSaude';
import { useSessao } from '@/features/sessao/SessaoProvider';
import { hojeIso, mesDe, porExtenso } from '@/lib/datas';
import { cores, espaco, modulos } from '@/theme/tokens';

const { cor: COR } = modulos.remedios;

// RN-70: consultas de hoje, calendário com consultas, início e fim de remédio, e o resumo do dia.
export default function CalendarioEConsultas() {
  const idosoId = useSessao().sessao?.user.id ?? null;
  const saude = useSaude(idosoId);
  const hoje = hojeIso();
  const [mes, setMes] = useState(mesDe(hoje));
  const [dia, setDia] = useState(hoje);
  const acoes = useAcoesRemedio(hoje, saude.recarregar);

  return (
    <>
      <Tela
        titulo="Calendário e Consultas"
        subtitulo="Toque num dia do calendário para ver as consultas e os remédios daquele dia. Para voltar, toque em Voltar, lá em cima."
        aoVoltar={() => router.back()}
      >
        <PortaoSaude saude={saude}>
          {(dados) => (
            <>
              {/* Adicionar fica antes do calendário, onde o olho chega primeiro. */}
              <BotaoAdicionarConsulta data={dia} />
              <ConsultasDeHoje consultas={dados.consultas} hoje={hoje} aoAbrir={acoes.abrirConsulta} />
              <TituloSecao titulo="Calendário" />
              <Calendario
                mes={mes}
                aoMudarMes={setMes}
                marcas={marcasDeSaude(dados.medicamentos, dados.consultas)}
                selecionado={dia}
                aoEscolher={setDia}
                hoje={hoje}
                legenda={Object.values(LEGENDA_SAUDE)}
              />
              <ResumoDoDia
                medicamentos={dados.medicamentos}
                consultas={dados.consultas}
                dia={dia}
                hoje={hoje}
                aoAbrirConsulta={acoes.abrirConsulta}
              />
            </>
          )}
        </PortaoSaude>
      </Tela>
      {acoes.janelas}
    </>
  );
}

function ConsultasDeHoje({
  consultas,
  hoje,
  aoAbrir,
}: {
  consultas: Consulta[];
  hoje: string;
  aoAbrir: (c: Consulta) => void;
}) {
  const deHoje = consultas.filter((c) => c.data === hoje).sort((a, b) => a.hora.localeCompare(b.hora));
  return (
    <>
      <TituloSecao titulo="Consultas de hoje" />
      {deHoje.length === 0 ? <Texto suave>Nenhuma consulta marcada para hoje.</Texto> : null}
      {deHoje.map((c) => (
        <CartaoConsulta key={c.id} c={c} aoAbrir={aoAbrir} />
      ))}
    </>
  );
}

type PropsResumo = {
  medicamentos: Medicamento[];
  consultas: Consulta[];
  dia: string;
  hoje: string;
  aoAbrirConsulta: (c: Consulta) => void;
};

/** Resumo do dia tocado no calendário: quantas consultas, quantos remédios e os horários. */
function ResumoDoDia({ medicamentos, consultas, dia, hoje, aoAbrirConsulta }: PropsResumo) {
  const resumo = resumoDoDia(medicamentos, consultas, dia);
  const eventos = eventosDoDia(medicamentos, consultas, dia);

  return (
    <Cartao corDestaque={COR}>
      <Texto variante="destaque" accessibilityRole="header" accessibilityLiveRegion="polite">
        {dia === hoje ? 'Hoje' : porExtenso(dia)}
      </Texto>
      <Texto style={{ color: COR, fontWeight: '700' }}>{textoResumo(resumo)}</Texto>

      {resumo.consultas.length ? (
        <View style={styles.bloco}>
          <Texto variante="pequeno" suave>
            Consultas
          </Texto>
          {resumo.consultas.map((c) => (
            <CartaoConsulta key={c.id} c={c} aoAbrir={aoAbrirConsulta} />
          ))}
        </View>
      ) : null}

      {resumo.doses.length ? (
        <View style={styles.bloco}>
          <Texto variante="pequeno" suave>
            Remédios e horários
          </Texto>
          {resumo.doses.map(({ hora, medicamento: m }) => {
            const dose = textoDose(m);
            return (
              <View
                key={`${m.id}-${hora}`}
                style={styles.dose}
                accessible
                accessibilityLabel={`${hora}, ${m.nome}${dose ? `, ${dose}` : ''}`}
              >
                <View style={estilosRemedio.hora}>
                  <Texto style={{ color: COR, fontWeight: '700' }}>{hora}</Texto>
                </View>
                <View style={styles.flex}>
                  <Texto style={{ fontWeight: '600' }}>{m.nome}</Texto>
                  {dose ? (
                    <Texto variante="pequeno" suave>
                      {dose}
                    </Texto>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      ) : null}

      {eventos.map((e) =>
        e.tipo === 'consulta' ? null : (
          <Selo
            key={`${e.tipo}-${e.medicamento.id}`}
            texto={`${e.tipo === 'inicio' ? 'Começa' : 'Último dia de'} ${e.medicamento.nome}`}
            cor={e.tipo === 'inicio' ? cores.azulInicio : cores.textoSuave}
          />
        ),
      )}
    </Cartao>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  bloco: { gap: espaco.pequeno },
  dose: { flexDirection: 'row', alignItems: 'center', gap: espaco.medio },
});
