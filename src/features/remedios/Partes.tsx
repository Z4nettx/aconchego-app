import { router } from 'expo-router';
import { ChevronRight, Droplets, Package, Pencil, Pill, Stethoscope, Trash2 } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/Aviso';
import { BotaoGrande } from '@/components/BotaoGrande';
import { BotaoIcone } from '@/components/BotaoIcone';
import { Cartao } from '@/components/Cartao';
import { ConfirmarAcao } from '@/components/ConfirmarAcao';
import { IconeAdicionar } from '@/components/IconeAdicionar';
import { IconeRedondo } from '@/components/IconeRedondo';
import { Selo } from '@/components/Selo';
import { Texto } from '@/components/Texto';
import { completa, curta, horaCurta } from '@/lib/datas';
import { cores, espaco, modulos, raio, sombra } from '@/theme/tokens';

import { textoDose, textoDosDias, type Consulta, type Medicamento } from './agenda';
import { ModalConsulta } from './ModalConsulta';
import { ModalRemedio } from './ModalRemedio';
import { excluirRemedio } from './salvar';
import type { useSaude } from './useSaude';

const { cor: COR, fundo: FUNDO } = modulos.remedios;
const ICONE_TIPO = { comprimido: Pill, gotas: Droplets, po: Package } as const;

export const iconeDoRemedio = (m: Medicamento) => (m.tipo ? ICONE_TIPO[m.tipo] : Pill);

export const alterarRemedio = (m: Medicamento) =>
  router.push({ pathname: '/remedios/[id]', params: { id: m.id } });
const alterarConsulta = (c: Consulta) =>
  router.push({ pathname: '/remedios/consulta/[id]', params: { id: c.id } });

/** Botão "Adicionar um remédio", com o comprimido e o sinal de mais. */
export function BotaoAdicionarRemedio() {
  return (
    <BotaoGrande
      icone={<IconeAdicionar Icone={Pill} cor={cores.textoSobrePrimaria} fundo={COR} />}
      label="Adicionar um remédio"
      onPress={() => router.push('/remedios/novo')}
    />
  );
}

/** Botão "Adicionar uma consulta", com o estetoscópio e o sinal de mais. */
export function BotaoAdicionarConsulta({ data }: { data: string }) {
  return (
    <BotaoGrande
      icone={<IconeAdicionar Icone={Stethoscope} cor={cores.textoSobrePrimaria} fundo={COR} />}
      label="Adicionar uma consulta"
      onPress={() => router.push({ pathname: '/remedios/consulta/nova', params: { data } })}
    />
  );
}

type Saude = ReturnType<typeof useSaude>;

/**
 * Carregando, erro e consentimento desligado (RN-55). Só mostra o conteúdo quando os
 * dados chegaram e a pessoa aceitou guardar dados de saúde.
 */
export function PortaoSaude({
  saude,
  children,
}: {
  saude: Saude;
  children: (dados: NonNullable<Saude['dados']>) => ReactNode;
}) {
  const { dados, erro, recarregar, ativarSaude } = saude;
  if (!dados) {
    return erro ? (
      <>
        <Aviso texto={erro} />
        <BotaoGrande label="Tentar de novo" onPress={() => void recarregar()} />
      </>
    ) : (
      <Texto suave>Carregando...</Texto>
    );
  }
  if (!dados.consentido) {
    return (
      <Cartao destaque>
        <Texto variante="destaque">Remédios e consultas estão desligados</Texto>
        <Texto>
          No cadastro, você preferiu não guardar dados de saúde. Para usar esta parte, o Aconchego
          precisa guardar os seus remédios e consultas, e quem cuida de você vai poder ver.
        </Texto>
        <BotaoGrande label="Concordo, ligar remédios" onPress={() => void ativarSaude()} />
        <Aviso texto={erro} />
      </Cartao>
    );
  }
  return <>{children(dados)}</>;
}

/**
 * Estado e janelas para abrir, alterar e excluir remédios e consultas. A tela põe
 * `janelas` no fim e passa `abrir`, `excluir` e `abrirConsulta` aos cartões.
 */
export function useAcoesRemedio(hoje: string, recarregar: () => Promise<void>) {
  const [excluindo, setExcluindo] = useState<Medicamento | null>(null);
  const [detalhe, setDetalhe] = useState<Medicamento | null>(null);
  const [consulta, setConsulta] = useState<Consulta | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const confirmarExclusao = async () => {
    const alvo = excluindo;
    setExcluindo(null);
    if (!alvo) return;
    const { erro: falha } = await excluirRemedio(alvo.id);
    setErro(falha);
    if (!falha) await recarregar();
  };

  const janelas = (
    <>
      <ConfirmarAcao
        visivel={excluindo !== null}
        titulo={`Excluir ${excluindo?.nome ?? 'o remédio'}?`}
        mensagem="Ele sai da sua lista e do calendário. Isso não pode ser desfeito. Se for só uma pausa, abra o remédio pelo lápis e toque em Parar."
        rotuloConfirmar="Sim, excluir"
        perigosa
        onConfirmar={() => void confirmarExclusao()}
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
        consulta={consulta}
        hoje={hoje}
        aoFechar={() => setConsulta(null)}
        aoAlterar={(c) => {
          setConsulta(null);
          alterarConsulta(c);
        }}
      />
    </>
  );

  return { abrir: setDetalhe, excluir: setExcluindo, abrirConsulta: setConsulta, erro, janelas };
}

/** Alterar e Excluir, com o nome escrito ao lado do ícone. */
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

type PropsCartao = {
  m: Medicamento;
  aoAbrir: (m: Medicamento) => void;
  aoExcluir: (m: Medicamento) => void;
};

/** Uma dose de hoje: ícone do tipo, nome, dose, instruções e a hora em destaque. */
export function CartaoDoseHoje({ hora, m, aoAbrir, aoExcluir }: PropsCartao & { hora: string }) {
  const dose = textoDose(m);
  return (
    <Cartao>
      <Pressable
        style={({ pressed }) => [styles.linha, pressed && styles.apertado]}
        accessibilityRole="button"
        accessibilityLabel={`${hora}, ${m.nome}${dose ? `, ${dose}` : ''}${m.instrucoes ? `, ${m.instrucoes}` : ''}. Toque para ver os detalhes.`}
        onPress={() => aoAbrir(m)}
      >
        <IconeRedondo Icone={iconeDoRemedio(m)} cor={COR} fundo={FUNDO} />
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
}

/** Um remédio da lista completa, com dias, horários, período e um selo de situação. */
export function CartaoRemedio({ m, aoAbrir, aoExcluir, selo }: PropsCartao & { selo?: string }) {
  const parado = !m.ativo;
  const dias = `${textoDosDias(m.dias_semana)}: ${m.horarios.map(horaCurta).join(', ')}`;
  const periodo = m.fim ? `Até ${completa(m.fim)}` : 'Uso contínuo';
  return (
    <Cartao>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${m.nome}${selo ? `, ${selo}` : ''}, ${textoDose(m)}, ${dias}, ${periodo}. Toque para ver os detalhes.`}
        onPress={() => aoAbrir(m)}
        style={({ pressed }) => [styles.linha, pressed && styles.apertado]}
      >
        <IconeRedondo
          Icone={iconeDoRemedio(m)}
          cor={parado ? cores.textoSuave : COR}
          fundo={parado ? cores.superficieSuave : FUNDO}
        />
        <View style={styles.flex}>
          <Texto variante="destaque" suave={parado}>
            {m.nome}
          </Texto>
          <Texto suave>{dias}</Texto>
          <Texto variante="pequeno" suave>
            {periodo}
          </Texto>
          {selo ? <Selo texto={selo} cor={parado ? cores.textoSuave : undefined} /> : null}
        </View>
      </Pressable>
      <Acoes m={m} aoExcluir={aoExcluir} />
    </Cartao>
  );
}

export const seloDeInicio = (m: Medicamento) => `Começa em ${curta(m.inicio)}`;

/** Cartão curto de consulta; o toque abre a janela com tudo. */
export function CartaoConsulta({ c, aoAbrir }: { c: Consulta; aoAbrir: (c: Consulta) => void }) {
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

export const estilosRemedio = StyleSheet.create({
  hora: { paddingHorizontal: espaco.pequeno + 2, paddingVertical: 4, borderRadius: 12, backgroundColor: FUNDO },
});

const styles = StyleSheet.create({
  linha: { flexDirection: 'row', gap: espaco.medio, alignItems: 'center' },
  flex: { flex: 1, gap: 2 },
  apertado: { opacity: 0.7 },
  hora: estilosRemedio.hora,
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
});
