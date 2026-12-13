import { CalendarDays, Clock, MapPin, Pencil, Stethoscope, X, type LucideIcon } from 'lucide-react-native';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';

import { BotaoGrande } from '@/components/BotaoGrande';
import { IconeRedondo } from '@/components/IconeRedondo';
import { Texto } from '@/components/Texto';
import { completa, diasEntre, horaCurta, porExtenso } from '@/lib/datas';
import { useCorDoModulo } from '@/theme/CorDoModulo';
import { cores, espaco, raio } from '@/theme/tokens';

import type { Consulta } from './agenda';

type Props = {
  consulta: Consulta | null;
  hoje: string;
  aoAlterar: (consulta: Consulta) => void;
  aoFechar: () => void;
};

/** "É hoje", "É amanhã", "Faltam 5 dias", "Foi há 2 dias". */
export function quandoE(data: string, hoje: string): string {
  const dias = diasEntre(hoje, data);
  if (dias === 0) return 'É hoje';
  if (dias === 1) return 'É amanhã';
  if (dias > 1) return `Faltam ${dias} dias`;
  return dias === -1 ? 'Foi ontem' : `Foi há ${-dias} dias`;
}

/** Tudo sobre uma consulta, aberto ao tocar no cartão dela. */
export function ModalConsulta({ consulta, hoje, aoAlterar, aoFechar }: Props) {
  const { cor, fundo } = useCorDoModulo();
  if (!consulta) return null;

  const linhas: { Icone: LucideIcon; rotulo: string; valor: string }[] = [
    { Icone: Stethoscope, rotulo: 'Com quem', valor: consulta.com_quem },
    { Icone: CalendarDays, rotulo: 'Dia', valor: `${porExtenso(consulta.data)} (${completa(consulta.data)})` },
    { Icone: Clock, rotulo: 'Horário', valor: horaCurta(consulta.hora) },
    { Icone: MapPin, rotulo: 'Onde', valor: consulta.local ?? 'Não informado' },
  ];

  return (
    <Modal visible transparent animationType="fade" onRequestClose={aoFechar} accessibilityViewIsModal>
      <View style={styles.fundo}>
        <ScrollView contentContainerStyle={styles.rolagem}>
          <View style={styles.caixa}>
            <Texto variante="titulo">Consulta</Texto>
            <View style={[styles.quando, { backgroundColor: fundo }]}>
              <Texto variante="destaque" style={{ color: cor }}>
                {quandoE(consulta.data, hoje)}
              </Texto>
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
            <Texto variante="pequeno" suave>
              Leve seus documentos, a carteirinha do convênio e a lista dos remédios que você toma.
            </Texto>
            <BotaoGrande Icone={Pencil} label="Alterar esta consulta" variante="secundario" onPress={() => aoAlterar(consulta)} />
            <BotaoGrande Icone={X} label="Fechar" onPress={aoFechar} />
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
  quando: { alignSelf: 'flex-start', paddingHorizontal: espaco.medio, paddingVertical: 4, borderRadius: 999 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: espaco.medio },
  flex: { flex: 1 },
});
