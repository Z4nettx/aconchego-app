import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/Aviso';
import { TelaComAbas } from '@/components/Abas';
import { BotaoGrande } from '@/components/BotaoGrande';
import { Calendario } from '@/components/Calendario';
import { Cartao } from '@/components/Cartao';
import { CartaoToque } from '@/components/CartaoToque';
import { Selo } from '@/components/Selo';
import { Texto } from '@/components/Texto';
import {
  dosesDoDia,
  eventosDoDia,
  LEGENDA_SAUDE,
  marcasDeSaude,
  textoDosDias,
  type Consulta,
  type Medicamento,
} from '@/features/remedios/agenda';
import { useSaude } from '@/features/remedios/useSaude';
import { useSessao } from '@/features/sessao/SessaoProvider';
import { completa, curta, horaCurta, hojeIso, mesDe, porExtenso } from '@/lib/datas';
import { cores, espaco } from '@/theme/tokens';

const abrirRemedio = (m: Medicamento) => router.push({ pathname: '/remedios/[id]', params: { id: m.id } });
const abrirConsulta = (c: Consulta) =>
  router.push({ pathname: '/remedios/consulta/[id]', params: { id: c.id } });

// RN-68 a RN-71: Visão geral (hoje) e Calendário (consultas, início e fim de remédio).
export default function Remedios() {
  const idosoId = useSessao().sessao?.user.id ?? null;
  const { dados, erro, recarregar, ativarSaude } = useSaude(idosoId);
  const hoje = hojeIso();
  const [mes, setMes] = useState(mesDe(hoje));
  const [dia, setDia] = useState(hoje);

  const carregando = !dados ? (
    erro ? (
      <>
        <Aviso texto={erro} />
        <BotaoGrande label="Tentar de novo" onPress={() => void recarregar()} />
      </>
    ) : (
      <Texto suave>Carregando...</Texto>
    )
  ) : null;

  // RN-55: sem consentimento de saúde, o módulo explica e oferece ativar.
  const desligado =
    dados && !dados.consentido ? (
      <Cartao destaque>
        <Texto variante="destaque">Remédios e consultas estão desligados</Texto>
        <Texto>
          No cadastro, você preferiu não guardar dados de saúde. Para usar esta parte, o Aconchego
          precisa guardar os seus remédios e consultas, e quem cuida de você vai poder ver.
        </Texto>
        <BotaoGrande label="Concordo, ligar remédios" onPress={() => void ativarSaude()} />
        <Aviso texto={erro} />
      </Cartao>
    ) : null;

  const visaoGeral = (
    <>
      <Texto variante="destaque">Hoje é {porExtenso(hoje)}</Texto>
      {carregando}
      {desligado}
      {dados?.consentido ? (
        <VisaoGeral medicamentos={dados.medicamentos} hoje={hoje} />
      ) : null}
    </>
  );

  const calendario = (
    <>
      {carregando}
      {desligado}
      {dados?.consentido ? (
        <>
          <Calendario
            mes={mes}
            aoMudarMes={setMes}
            marcas={marcasDeSaude(dados.medicamentos, dados.consultas)}
            selecionado={dia}
            aoEscolher={setDia}
            hoje={hoje}
            legenda={Object.values(LEGENDA_SAUDE)}
          />
          <DoDia medicamentos={dados.medicamentos} consultas={dados.consultas} dia={dia} hoje={hoje} />
          <BotaoGrande
            label="Adicionar consulta"
            onPress={() => router.push({ pathname: '/remedios/consulta/nova', params: { data: dia } })}
          />
          <ProximasConsultas consultas={dados.consultas} hoje={hoje} />
        </>
      ) : null}
    </>
  );

  return (
    <TelaComAbas
      titulo="Remédios"
      aoVoltar={() => router.back()}
      paginas={[
        { titulo: 'Visão geral', conteudo: visaoGeral },
        { titulo: 'Calendário', conteudo: calendario },
      ]}
    />
  );
}

function VisaoGeral({ medicamentos, hoje }: { medicamentos: Medicamento[]; hoje: string }) {
  const doses = dosesDoDia(medicamentos, hoje);
  const ativos = medicamentos.filter((m) => m.ativo);
  const parados = medicamentos.filter((m) => !m.ativo);

  return (
    <>
      <Texto variante="destaque" accessibilityRole="header">
        Remédios de hoje
      </Texto>
      {doses.length === 0 ? <Texto suave>Nenhum remédio para hoje.</Texto> : null}
      {doses.map(({ hora, medicamento: m }) => (
        <CartaoToque
          key={`${m.id}-${hora}`}
          rotulo={`${hora}, ${m.nome}, ${m.dosagem}${m.instrucoes ? `, ${m.instrucoes}` : ''}. Toque para alterar.`}
          onPress={() => abrirRemedio(m)}
        >
          <View style={styles.linha}>
            <Texto variante="titulo" style={styles.hora}>
              {hora}
            </Texto>
            <View style={styles.flex}>
              <Texto variante="destaque">{m.nome}</Texto>
              <Texto>{m.dosagem}</Texto>
              {m.instrucoes ? <Texto suave>{m.instrucoes}</Texto> : null}
            </View>
          </View>
        </CartaoToque>
      ))}
      <BotaoGrande label="Adicionar remédio" onPress={() => router.push('/remedios/novo')} />

      {ativos.length ? (
        <Texto variante="destaque" accessibilityRole="header">
          Todos os seus remédios
        </Texto>
      ) : null}
      {ativos.map((m) => (
        <CartaoToque
          key={m.id}
          rotulo={`${m.nome}, ${m.dosagem}, ${textoDosDias(m.dias_semana)}, ${m.horarios.map(horaCurta).join(', ')}. Toque para alterar.`}
          onPress={() => abrirRemedio(m)}
        >
          <Texto variante="destaque">{m.nome}</Texto>
          <Texto>
            {textoDosDias(m.dias_semana)}: {m.horarios.map(horaCurta).join(', ')}
          </Texto>
          <Texto suave>{m.fim ? `Até ${completa(m.fim)}` : 'Uso contínuo'}</Texto>
          {m.inicio > hoje ? <Selo texto={`Começa em ${curta(m.inicio)}`} /> : null}
          {m.fim && m.fim < hoje ? <Selo texto="Já terminou" /> : null}
        </CartaoToque>
      ))}

      {parados.length ? (
        <>
          <Texto variante="destaque" accessibilityRole="header">
            Remédios parados
          </Texto>
          {parados.map((m) => (
            <CartaoToque key={m.id} rotulo={`${m.nome}, parado.`} onPress={() => abrirRemedio(m)}>
              <Texto suave>{m.nome}</Texto>
            </CartaoToque>
          ))}
        </>
      ) : null}
    </>
  );
}

function DoDia({
  medicamentos,
  consultas,
  dia,
  hoje,
}: {
  medicamentos: Medicamento[];
  consultas: Consulta[];
  dia: string;
  hoje: string;
}) {
  const eventos = eventosDoDia(medicamentos, consultas, dia);
  return (
    <>
      <Texto variante="destaque" accessibilityRole="header" accessibilityLiveRegion="polite">
        {dia === hoje ? 'Hoje' : porExtenso(dia)}
      </Texto>
      {eventos.length === 0 ? <Texto suave>Nada marcado neste dia.</Texto> : null}
      {eventos.map((e) =>
        e.tipo === 'consulta' ? (
          <CartaoToque
            key={e.consulta.id}
            rotulo={`Consulta às ${horaCurta(e.consulta.hora)} com ${e.consulta.com_quem}${e.consulta.local ? `, em ${e.consulta.local}` : ''}. Toque para alterar.`}
            onPress={() => abrirConsulta(e.consulta)}
            destaque
          >
            <Selo texto="Consulta" />
            <Texto variante="destaque">
              {horaCurta(e.consulta.hora)}, {e.consulta.com_quem}
            </Texto>
            {e.consulta.local ? <Texto>{e.consulta.local}</Texto> : null}
          </CartaoToque>
        ) : (
          <CartaoToque
            key={`${e.tipo}-${e.medicamento.id}`}
            rotulo={`${e.tipo === 'inicio' ? 'Começa' : 'Último dia de'} ${e.medicamento.nome}. Toque para alterar.`}
            onPress={() => abrirRemedio(e.medicamento)}
          >
            <Selo texto={e.tipo === 'inicio' ? 'Começa' : 'Último dia'} tom={e.tipo === 'inicio' ? 'sucesso' : 'espera'} />
            <Texto variante="destaque">{e.medicamento.nome}</Texto>
          </CartaoToque>
        ),
      )}
    </>
  );
}

function ProximasConsultas({ consultas, hoje }: { consultas: Consulta[]; hoje: string }) {
  const proximas = consultas.filter((c) => c.data >= hoje).slice(0, 5);
  if (!proximas.length) return null;
  return (
    <>
      <Texto variante="destaque" accessibilityRole="header">
        Próximas consultas
      </Texto>
      {proximas.map((c) => (
        <CartaoToque
          key={c.id}
          rotulo={`${completa(c.data)} às ${horaCurta(c.hora)}, ${c.com_quem}. Toque para alterar.`}
          onPress={() => abrirConsulta(c)}
        >
          <Texto variante="destaque">
            {curta(c.data)} às {horaCurta(c.hora)}
          </Texto>
          <Texto>{c.com_quem}</Texto>
        </CartaoToque>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  linha: { flexDirection: 'row', gap: espaco.medio, alignItems: 'flex-start' },
  hora: { color: cores.primaria, minWidth: 88 },
  flex: { flex: 1, gap: 4 },
});
