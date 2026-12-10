import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Clock, X } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { Texto } from '@/components/Texto';
import { useCorDoModulo } from '@/theme/CorDoModulo';
import { ALVO_MINIMO, cores, espaco, raio } from '@/theme/tokens';

type Props = {
  /** "HH:MM" */
  valor: string;
  aoMudar: (valor: string) => void;
  /** O que o leitor de tela fala antes do horário ("Horário 1"). */
  rotulo: string;
  cor?: string;
  /** Mostra o "x" para tirar este horário. */
  aoTirar?: () => void;
};

const dois = (n: number) => String(n).padStart(2, '0');

/** Toque no horário para abrir o relógio do celular e escolher à vontade (RN-13). */
export function CampoHorario({ valor, aoMudar, rotulo, cor: corPropria, aoTirar }: Props) {
  const doModulo = useCorDoModulo().cor;
  const cor = corPropria ?? doModulo;
  const abrir = () => {
    const [hora, minuto] = valor.split(':').map(Number);
    const atual = new Date();
    atual.setHours(hora, minuto, 0, 0);
    DateTimePickerAndroid.open({
      mode: 'time',
      is24Hour: true,
      value: atual,
      onChange: (evento, escolhido) => {
        if (evento.type === 'set' && escolhido) {
          aoMudar(`${dois(escolhido.getHours())}:${dois(escolhido.getMinutes())}`);
        }
      },
    });
  };

  return (
    <View style={styles.linha}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${rotulo}: ${valor}. Toque para mudar.`}
        onPress={abrir}
        style={({ pressed }) => [styles.horario, { borderColor: cor, opacity: pressed ? 0.8 : 1 }]}
      >
        <Clock size={22} color={cor} strokeWidth={2.3} />
        <Texto variante="destaque" style={{ color: cor }}>
          {valor}
        </Texto>
      </Pressable>
      {aoTirar ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Tirar o horário ${valor}`}
          onPress={aoTirar}
          style={styles.tirar}
        >
          <X size={22} color={cores.textoSuave} strokeWidth={2.3} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', gap: espaco.minimo },
  horario: {
    minHeight: ALVO_MINIMO,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.pequeno,
    paddingHorizontal: espaco.medio,
    borderWidth: 2,
    borderRadius: raio,
    backgroundColor: cores.superficie,
  },
  tirar: { width: 44, height: ALVO_MINIMO, alignItems: 'center', justifyContent: 'center' },
});
