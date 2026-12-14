import { Pressable, StyleSheet, View } from "react-native";

import { Texto } from "@/components/Texto";
import { cores, espaco, sombra } from "@/theme/tokens";

import { TAMANHO_PIN } from "./trava";

const LINHAS = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
  ["", "0", "apagar"],
];

/** Diâmetro das teclas redondas: bem acima do alvo mínimo (56) e cabe em 3 colunas num celular de 360. */
const DIAMETRO = 84;

type Props = {
  valor: string;
  aoMudar: (valor: string) => void;
  desativado?: boolean;
};

/** Teclas grandes na própria tela, sem depender do teclado do celular. */
export function TecladoPin({ valor, aoMudar, desativado = false }: Props) {
  return (
    <View style={styles.bloco}>
      <View
        accessible
        accessibilityLabel={`${valor.length} de ${TAMANHO_PIN} números digitados`}
        style={styles.pontos}
      >
        {Array.from({ length: TAMANHO_PIN }, (_, i) => (
          <View
            key={i}
            style={[styles.ponto, i < valor.length && styles.pontoCheio]}
          />
        ))}
      </View>

      <View style={styles.grade}>
        {LINHAS.map((linha, l) => (
          <View key={l} style={styles.linha}>
            {linha.map((tecla) =>
              tecla === "" ? (
                <View key="vazia" style={styles.tecla} />
              ) : (
                <Pressable
                  key={tecla}
                  accessibilityRole="button"
                  accessibilityLabel={tecla === "apagar" ? "Apagar" : tecla}
                  disabled={desativado}
                  onPress={() => {
                    if (tecla === "apagar") aoMudar(valor.slice(0, -1));
                    else if (valor.length < TAMANHO_PIN) aoMudar(valor + tecla);
                  }}
                  style={({ pressed }) => [
                    styles.tecla,
                    tecla === "apagar"
                      ? styles.teclaApagar
                      : styles.teclaNumero,
                    pressed &&
                      (tecla === "apagar"
                        ? styles.apagarApertada
                        : styles.numeroApertada),
                    desativado && styles.desativada,
                  ]}
                >
                  {({ pressed }) =>
                    tecla === "apagar" ? (
                      <Texto
                        variante="destaque"
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        style={styles.textoApagar}
                      >
                        Apagar
                      </Texto>
                    ) : (
                      <Texto
                        variante="titulo"
                        style={[styles.numero, pressed && styles.numeroClaro]}
                      >
                        {tecla}
                      </Texto>
                    )
                  }
                </Pressable>
              ),
            )}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bloco: { gap: espaco.grande, alignItems: "center" },
  pontos: { flexDirection: "row", justifyContent: "center", gap: espaco.medio },
  ponto: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: cores.primaria,
  },
  pontoCheio: { backgroundColor: cores.primaria },
  grade: { gap: espaco.medio },
  linha: { flexDirection: "row", justifyContent: "center", gap: espaco.grande },
  tecla: {
    width: DIAMETRO,
    height: DIAMETRO,
    borderRadius: DIAMETRO / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  teclaNumero: {
    ...sombra,
    borderWidth: 2,
    borderColor: cores.borda,
    backgroundColor: cores.superficie,
  },
  numeroApertada: {
    backgroundColor: cores.primaria,
    borderColor: cores.primaria,
    transform: [{ scale: 0.95 }],
  },
  numero: { fontWeight: "700", fontVariant: ["tabular-nums"] },
  numeroClaro: { color: cores.textoSobrePrimaria },
  teclaApagar: { paddingHorizontal: espaco.minimo },
  apagarApertada: { backgroundColor: cores.superficieSuave },
  textoApagar: { color: cores.primaria },
  desativada: { opacity: 0.5 },
});
