import { StyleSheet, View } from 'react-native';

import { Texto } from '@/components/Texto';
import { cores, espaco } from '@/theme/tokens';

type Props = { texto: string; tom?: 'sucesso' | 'espera' };

/** Etiqueta curta de situação, sempre com texto (a cor sozinha não informa). */
export function Selo({ texto, tom = 'espera' }: Props) {
  const sucesso = tom === 'sucesso';
  return (
    <View style={[styles.selo, sucesso ? styles.sucesso : styles.espera]}>
      <Texto style={{ color: sucesso ? cores.textoSobreSucesso : cores.primaria }}>{texto}</Texto>
    </View>
  );
}

const styles = StyleSheet.create({
  selo: {
    alignSelf: 'flex-start',
    paddingHorizontal: espaco.medio,
    paddingVertical: espaco.pequeno / 2,
    borderRadius: 999,
    borderWidth: 2,
  },
  sucesso: { backgroundColor: cores.sucesso, borderColor: cores.sucesso },
  espera: { backgroundColor: cores.fundo, borderColor: cores.primaria },
});
