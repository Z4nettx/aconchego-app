import { StyleSheet, View } from 'react-native';

import { Texto } from '@/components/Texto';
import { useCorDoModulo } from '@/theme/CorDoModulo';
import { cores, espaco } from '@/theme/tokens';

type Props = { texto: string; tom?: 'sucesso' | 'espera'; cor?: string };

/** Etiqueta curta de situação, sempre com texto (a cor sozinha não informa). */
export function Selo({ texto, tom = 'espera', cor: corPropria }: Props) {
  const doModulo = useCorDoModulo().cor;
  const cor = corPropria ?? doModulo;
  const sucesso = tom === 'sucesso';
  return (
    <View style={[styles.selo, sucesso ? styles.sucesso : [styles.espera, { borderColor: cor }]]}>
      <Texto variante="pequeno" style={{ color: sucesso ? cores.textoSobreSucesso : cor, fontWeight: '700' }}>
        {texto}
      </Texto>
    </View>
  );
}

const styles = StyleSheet.create({
  selo: {
    alignSelf: 'flex-start',
    paddingHorizontal: espaco.medio - 4,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1.5,
  },
  sucesso: { backgroundColor: cores.sucesso, borderColor: cores.sucesso },
  espera: { backgroundColor: cores.superficie },
});
