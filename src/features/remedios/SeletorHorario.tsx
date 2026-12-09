import { StyleSheet, View } from 'react-native';

import { BotaoGrande } from '@/components/BotaoGrande';
import { Texto } from '@/components/Texto';
import { cores, espaco, raio } from '@/theme/tokens';

type Props = {
  /** "HH:MM" */
  valor: string;
  aoMudar: (valor: string) => void;
  rotulo: string;
};

const dois = (n: number) => String(n).padStart(2, '0');

/** Hora de 1 em 1 e minuto de 5 em 5, com botões grandes (sem o relógio do Android). */
export function SeletorHorario({ valor, aoMudar, rotulo }: Props) {
  const [hora, minuto] = valor.split(':').map(Number);
  const mudar = (h: number, m: number) => aoMudar(`${dois((h + 24) % 24)}:${dois((m + 60) % 60)}`);

  return (
    <View style={styles.caixa} accessible={false}>
      <Texto variante="destaque">{rotulo}</Texto>
      <Texto
        style={styles.valor}
        accessibilityLiveRegion="polite"
        accessibilityLabel={`${hora} horas e ${minuto} minutos`}
      >
        {valor}
      </Texto>
      <View style={styles.linha}>
        <View style={styles.coluna}>
          <BotaoGrande label="+ 1 hora" variante="secundario" onPress={() => mudar(hora + 1, minuto)} />
          <BotaoGrande label="- 1 hora" variante="secundario" onPress={() => mudar(hora - 1, minuto)} />
        </View>
        <View style={styles.coluna}>
          <BotaoGrande label="+ 5 min" variante="secundario" onPress={() => mudar(hora, minuto + 5)} />
          <BotaoGrande label="- 5 min" variante="secundario" onPress={() => mudar(hora, minuto - 5)} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  caixa: {
    gap: espaco.medio,
    padding: espaco.medio,
    borderWidth: 2,
    borderColor: cores.borda,
    borderRadius: raio,
    backgroundColor: cores.superficie,
  },
  valor: { fontSize: 44, lineHeight: 56, fontWeight: '700', textAlign: 'center', color: cores.primaria },
  linha: { flexDirection: 'row', gap: espaco.pequeno },
  coluna: { flex: 1, gap: espaco.pequeno },
});
