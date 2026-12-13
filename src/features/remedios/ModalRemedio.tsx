import { CalendarDays, CalendarRange, CirclePause, Clock, Droplets, Info, Package, Pencil, Pill, X, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/Aviso';
import { BotaoGrande } from '@/components/BotaoGrande';
import { IconeRedondo } from '@/components/IconeRedondo';
import { Selo } from '@/components/Selo';
import { Texto } from '@/components/Texto';
import { completa, horaCurta } from '@/lib/datas';
import { useCorDoModulo } from '@/theme/CorDoModulo';
import { cores, espaco, raio } from '@/theme/tokens';

import { ROTULO_TIPO, textoDose, textoDosDias, type Medicamento } from './agenda';
import { mudarAtivo } from './salvar';

type Props = {
  remedio: Medicamento | null;
  hoje: string;
  aoAlterar: (m: Medicamento) => void;
  /** Depois de parar ou voltar a tomar, para a tela recarregar. */
  aoMudar: () => void;
  aoFechar: () => void;
};

const ICONE_TIPO = { comprimido: Pill, gotas: Droplets, po: Package } as const;

/** Tudo sobre um remédio, aberto ao tocar no cartão, com a opção de parar. */
export function ModalRemedio({ remedio, hoje, aoAlterar, aoMudar, aoFechar }: Props) {
  const { cor, fundo } = useCorDoModulo();
  const [confirmando, setConfirmando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  if (!remedio) return null;
  const m = remedio;

  const fechar = () => {
    setConfirmando(false);
    setErro(null);
    aoFechar();
  };

  const trocar = async () => {
    setEnviando(true);
    const { erro: falha } = await mudarAtivo(m.id, !m.ativo);
    setEnviando(false);
    if (falha) return setErro(falha);
    setConfirmando(false);
    aoMudar();
    aoFechar();
  };

  const situacao = !m.ativo
    ? 'Parado'
    : m.inicio > hoje
      ? `Começa em ${completa(m.inicio)}`
      : m.fim && m.fim < hoje
        ? 'Já terminou'
        : 'Tomando';

  const linhas: { Icone: LucideIcon; rotulo: string; valor: string }[] = [
    { Icone: m.tipo ? ICONE_TIPO[m.tipo] : Pill, rotulo: 'Quanto tomar', valor: textoDose(m) || 'Não informado' },
    { Icone: Clock, rotulo: 'Horários', valor: m.horarios.map(horaCurta).join(', ') },
    { Icone: CalendarDays, rotulo: 'Dias', valor: textoDosDias(m.dias_semana) },
    {
      Icone: CalendarRange,
      rotulo: 'Período',
      valor: `Desde ${completa(m.inicio)}, ${m.fim ? `até ${completa(m.fim)}` : 'uso contínuo'}`,
    },
  ];
  if (m.instrucoes) linhas.push({ Icone: Info, rotulo: 'Cuidado', valor: m.instrucoes });

  return (
    <Modal visible transparent animationType="fade" onRequestClose={fechar} accessibilityViewIsModal>
      <View style={styles.fundo}>
        <ScrollView contentContainerStyle={styles.rolagem}>
          <View style={styles.caixa}>
            <Texto variante="titulo" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
              {m.nome}
            </Texto>
            <View style={styles.selos}>
              {m.tipo ? <Selo texto={ROTULO_TIPO[m.tipo]} /> : null}
              <Selo texto={situacao} tom={situacao === 'Tomando' ? 'sucesso' : 'espera'} />
            </View>
            {linhas.map((l) => (
              <View key={l.rotulo} style={styles.linha}>
                <IconeRedondo Icone={l.Icone} cor={cor} fundo={fundo} tamanho={44} />
                <View style={styles.flex}>
                  <Texto variante="pequeno" suave>
                    {l.rotulo}
                  </Texto>
                  <Texto variante="destaque">{l.valor}</Texto>
                </View>
              </View>
            ))}

            <Aviso texto={erro} />
            {confirmando ? (
              <View style={styles.confirmar}>
                <Texto variante="destaque">Parar {m.nome}?</Texto>
                <Texto>Ele sai da lista de hoje e fica guardado. Você pode voltar a tomar depois.</Texto>
                <BotaoGrande
                  label={enviando ? 'Parando...' : 'Sim, parar'}
                  variante="perigo"
                  desabilitado={enviando}
                  onPress={() => void trocar()}
                />
                <BotaoGrande label="Não, voltar" variante="secundario" onPress={() => setConfirmando(false)} />
              </View>
            ) : m.ativo ? (
              <BotaoGrande Icone={CirclePause} label="Parar este remédio" variante="perigo" onPress={() => setConfirmando(true)} />
            ) : (
              <BotaoGrande
                label={enviando ? 'Salvando...' : 'Voltar a tomar'}
                desabilitado={enviando}
                onPress={() => void trocar()}
              />
            )}
            <BotaoGrande Icone={Pencil} label="Alterar este remédio" variante="secundario" onPress={() => aoAlterar(m)} />
            <BotaoGrande Icone={X} label="Fechar" variante="secundario" onPress={fechar} />
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fundo: { flex: 1, backgroundColor: 'rgba(43, 33, 24, 0.7)' },
  rolagem: { flexGrow: 1, justifyContent: 'center', padding: espaco.grande },
  caixa: { gap: espaco.medio, padding: espaco.grande, borderRadius: raio, backgroundColor: cores.superficie },
  selos: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.pequeno },
  linha: { flexDirection: 'row', alignItems: 'center', gap: espaco.medio },
  flex: { flex: 1 },
  confirmar: {
    gap: espaco.medio,
    padding: espaco.medio,
    borderRadius: raio - 4,
    backgroundColor: cores.fundoPerigo,
  },
});
