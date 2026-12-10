import { router } from 'expo-router';
import {
  CalendarDays,
  ChevronRight,
  Droplets,
  LayoutList,
  Package,
  Pencil,
  Pill,
  Plus,
  Stethoscope,
  Trash2,
} from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/Aviso';
import { TelaComAbas } from '@/components/Abas';
import { BotaoGrande } from '@/components/BotaoGrande';
import { BotaoIcone } from '@/components/BotaoIcone';
import { Calendario } from '@/components/Calendario';
import { Cartao } from '@/components/Cartao';
import { ConfirmarAcao } from '@/components/ConfirmarAcao';
import { IconeRedondo } from '@/components/IconeRedondo';
import { Selo } from '@/components/Selo';
import { Texto } from '@/components/Texto';
import { TituloSecao } from '@/components/TituloSecao';
import {
  marcasDeSaude,
  dosesDoDia,
  eventosDoDia,
  LEGENDA_SAUDE,
  resumoDoDia,
  textoDose,
  textoDosDias,
  textoResumo,
  type Consulta,
  type Medicamento,
} from '@/features/remedios/agenda';
import { ModalConsulta } from '@/features/remedios/ModalConsulta';
import { ModalRemedio } from '@/features/remedios/ModalRemedio';
import { excluirRemedio } from '@/features/remedios/salvar';
import { useSaude } from '@/features/remedios/useSaude';
import { useSessao } from '@/features/sessao/SessaoProvider';
import { completa, curta, horaCurta, hojeIso, mesDe, porExtenso } from '@/lib/datas';
import { cores, espaco, modulos, raio, sombra } from '@/theme/tokens';

const { cor: COR, fundo: FUNDO } = modulos.remedios;
const ICONE_TIPO = { comprimido: Pill, gotas: Droplets, po: Package } as const;

const alterarRemedio = (m: Medicamento) => router.push({ pathname: '/remedios/[id]', params: { id: m.id } });
const alterarConsulta = (c: Consulta) =>
  router.push({ pathname: '/remedios/consulta/[id]', params: { id: c.id } });

// RN-68 a RN-71: Visão geral (hoje) e Calendário (consultas, início e fim de remédio).
export default function Remedios() {
  const idosoId = useSessao().sessao?.user.id ?? null;
  const { dados, erro, recarregar, ativarSaude } = useSaude(idosoId);
  const hoje = hojeIso();
  const [mes, setMes] = useState(mesDe(hoje));
  const [dia, setDia] = useState(hoje);
  const [excluindo, setExcluindo] = useState<Medicamento | null>(null);
  const [aberta, setAberta] = useState<Consulta | null>(null);
  const [detalhe, setDetalhe] = useState<Medicamento | null>(null);
  const [erroAcao, setErroAcao] = useState<string | null>(null);

  const excluir = async () => {
    const alvo = excluindo;
    setExcluindo(null);
    if (!alvo) return;
    const { erro: falha } = await excluirRemedio(alvo.id);
    setErroAcao(falha);
    if (!falha) await recarregar();
  };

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
      <View style={styles.hoje}>
        <CalendarDays size={24} color={COR} />
        <Texto variante="destaque" style={[styles.flex, { color: COR }]}>
          Hoje é {porExtenso(hoje)}
        </Texto>
      </View>
      {carregando}
      {desligado}
      <Aviso texto={erroAcao} />
      {dados?.consentido ? (
        <VisaoGeral
          medicamentos={dados.medicamentos}
          hoje={hoje}
          aoExcluir={setExcluindo}
          aoAbrir={setDetalhe}
        />
      ) : null}
    </>
  );

  const calendario = (
    <>
      {carregando}
      {desligado}
      {dados?.consentido ? (
        <>
          {/* Adicionar fica antes do calendário, onde o olho chega primeiro. */}
          <BotaoGrande
            icone={<Stethoscope size={24} color={cores.textoSobrePrimaria} />}
            label="Adicionar consulta"
            onPress={() => router.push({ pathname: '/remedios/consulta/nova', params: { data: dia } })}
          />
          <ConsultasDeHoje consultas={dados.consultas} hoje={hoje} aoAbrir={setAberta} />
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
            aoAbrirConsulta={setAberta}
          />
        </>
      ) : null}
    </>
  );

  return (
    <>
      <TelaComAbas
        titulo="Remédios"
        aoVoltar={() => router.back()}
        paginas={[
          { titulo: 'Visão geral', Icone: LayoutList, conteudo: visaoGeral },
          { titulo: 'Calendário', Icone: CalendarDays, conteudo: calendario },
        ]}
      />
      <ConfirmarAcao
        visivel={excluindo !== null}
        titulo={`Excluir ${excluindo?.nome ?? 'o remédio'}?`}
        mensagem="Ele sai da sua lista e do calendário. Isso não pode ser desfeito. Se for só uma pausa, abra o remédio pelo lápis e toque em Parar."
        rotuloConfirmar="Sim, excluir"
        perigosa
        onConfirmar={() => void excluir()}
        onCancelar={() => setExcluindo(null)}
      />
      <ModalRemedio
        remedio={detalhe}
        hoje={hoje}
        aoFechar={() => setDetalhe(null)}
        aoMudar={() => void recarregar()}
        aoAlterar={(m) => {
          setDetalhe(null);
          alterarRemedio(m);
        }}
      />
      <ModalConsulta
        consulta={aberta}
        hoje={hoje}
        aoFechar={() => setAberta(null)}
        aoAlterar={(c) => {
          setAberta(null);
          alterarConsulta(c);
        }}
      />
    </>
  );
}

/** Lápis e lixeira, sempre visíveis e com nome para o leitor de tela. */
function Acoes({ m, aoExcluir }: { m: Medicamento; aoExcluir: (m: Medicamento) => void }) {
  return (
    <View style={styles.acoes}>
      <BotaoIcone Icone={Pencil} rotulo={`Alterar ${m.nome}`} cor={COR} fundo={FUNDO} onPress={() => alterarRemedio(m)} />
      <BotaoIcone
        Icone={Trash2}
        rotulo={`Excluir ${m.nome}`}
        cor={cores.perigo}
        fundo={cores.fundoPerigo}
        onPress={() => aoExcluir(m)}
      />
    </View>
  );
}

type PropsVisao = {
  medicamentos: Medicamento[];
  hoje: string;
  aoExcluir: (m: Medicamento) => void;
  aoAbrir: (m: Medicamento) => void;
};

function VisaoGeral({ medicamentos, hoje, aoExcluir, aoAbrir }: PropsVisao) {
  const doses = dosesDoDia(medicamentos, hoje);
  const ativos = medicamentos.filter((m) => m.ativo);
  const parados = medicamentos.filter((m) => !m.ativo);

  return (
    <>
      <TituloSecao
        titulo="Remédios de hoje"
        acao={{ rotulo: 'Adicionar remédio', Icone: Plus, aoTocar: () => router.push('/remedios/novo') }}
      />
      {doses.length === 0 ? <Texto suave>Nenhum remédio para hoje.</Texto> : null}
      {doses.map(({ hora, medicamento: m }) => {
        const dose = textoDose(m);
        const Icone = m.tipo ? ICONE_TIPO[m.tipo] : Pill;
        return (
          <Cartao key={`${m.id}-${hora}`}>
            <Pressable
              style={({ pressed }) => [styles.linha, pressed && styles.apertado]}
              accessibilityRole="button"
              accessibilityLabel={`${hora}, ${m.nome}${dose ? `, ${dose}` : ''}${m.instrucoes ? `, ${m.instrucoes}` : ''}. Toque para ver os detalhes.`}
              onPress={() => aoAbrir(m)}
            >
              <IconeRedondo Icone={Icone} cor={COR} fundo={FUNDO} />
              <View style={styles.flex}>
                <Texto variante="destaque">{m.nome}</Texto>
                {dose ? <Texto suave>{dose}</Texto> : null}
                {m.instrucoes ? (
                  <Texto variante="pequeno" suave>
                    {m.instrucoes}
                  </Texto>
                ) : null}
              </View>
              <View style={styles.hora}>
                <Texto variante="destaque" style={{ color: COR }}>
                  {hora}
                </Texto>
              </View>
            </Pressable>
            <Acoes m={m} aoExcluir={aoExcluir} />
          </Cartao>
        );
      })}

      {ativos.length ? <TituloSecao titulo="Todos os seus remédios" /> : null}
      {ativos.map((m) => (
        <Cartao key={m.id}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${m.nome}, ${textoDose(m)}, ${textoDosDias(m.dias_semana)}, ${m.horarios.map(horaCurta).join(', ')}. Toque para ver os detalhes.`}
            onPress={() => aoAbrir(m)}
            style={({ pressed }) => [styles.bloco, pressed && styles.apertado]}
          >
            <Texto variante="destaque">{m.nome}</Texto>
            <Texto suave>
              {textoDosDias(m.dias_semana)}: {m.horarios.map(horaCurta).join(', ')}
            </Texto>
            <Texto variante="pequeno" suave>
              {m.fim ? `Até ${completa(m.fim)}` : 'Uso contínuo'}
            </Texto>
            {m.inicio > hoje ? <Selo texto={`Começa em ${curta(m.inicio)}`} /> : null}
            {m.fim && m.fim < hoje ? <Selo texto="Já terminou" /> : null}
          </Pressable>
          <Acoes m={m} aoExcluir={aoExcluir} />
        </Cartao>
      ))}

      {parados.length ? (
        <>
          <TituloSecao titulo="Remédios parados" />
          {parados.map((m) => (
            <Cartao key={m.id}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${m.nome}, parado. Toque para ver os detalhes.`}
                onPress={() => aoAbrir(m)}
                style={({ pressed }) => [styles.bloco, pressed && styles.apertado]}
              >
                <Texto variante="destaque" suave>
                  {m.nome}
                </Texto>
                <Selo texto="Parado" />
              </Pressable>
              <Acoes m={m} aoExcluir={aoExcluir} />
            </Cartao>
          ))}
        </>
      ) : null}
    </>
  );
}

/** Cartão curto de consulta; o toque abre o modal com tudo. */
function CartaoConsulta({ c, aoAbrir }: { c: Consulta; aoAbrir: (c: Consulta) => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Consulta às ${horaCurta(c.hora)} com ${c.com_quem}. Toque para ver os detalhes.`}
      onPress={() => aoAbrir(c)}
      style={({ pressed }) => [styles.consulta, pressed && { opacity: 0.85 }]}
    >
      <IconeRedondo Icone={Stethoscope} cor={COR} fundo={FUNDO} />
      <View style={styles.flex}>
        <Texto variante="destaque">{c.com_quem}</Texto>
        <Texto suave>
          {horaCurta(c.hora)}
          {c.local ? ` · ${c.local}` : ''}
        </Texto>
      </View>
      <ChevronRight size={26} color={COR} />
    </Pressable>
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
                <View style={styles.hora}>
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
  hoje: { flexDirection: 'row', alignItems: 'center', gap: espaco.pequeno },
  linha: { flexDirection: 'row', gap: espaco.medio, alignItems: 'center' },
  flex: { flex: 1, gap: 2 },
  bloco: { gap: espaco.pequeno },
  apertado: { opacity: 0.7 },
  hora: { paddingHorizontal: espaco.pequeno + 2, paddingVertical: 4, borderRadius: 12, backgroundColor: FUNDO },
  acoes: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: espaco.medio,
    paddingTop: espaco.pequeno,
    borderTopWidth: 1,
    borderTopColor: cores.bordaLeve,
  },
  consulta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.medio,
    padding: espaco.medio,
    borderRadius: raio,
    borderWidth: 1,
    borderColor: cores.bordaLeve,
    backgroundColor: cores.superficie,
    ...sombra,
  },
  dose: { flexDirection: 'row', alignItems: 'center', gap: espaco.medio },
});
