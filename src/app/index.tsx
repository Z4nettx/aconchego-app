import { StyleSheet, Text, View } from 'react-native';

// Tela provisória: substituída pelo redirecionamento de sessão na task 1.3.1.
export default function Inicio() {
  return (
    <View style={styles.container}>
      <Text style={styles.titulo}>Aconchego</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  titulo: {
    fontSize: 28,
    color: '#1A1A1A',
  },
});
