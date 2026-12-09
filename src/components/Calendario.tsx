import { Pressable, StyleSheet, View } from 'react-native';

import { BotaoGrande } from '@/components/BotaoGrande';
import { Texto } from '@/components/Texto';
import { gradeDoMes, INICIAIS_DIA, mudarMes, NOMES_MES, tituloDoMes, type Mes } from '@/lib/datas';
import { ALVO_MINIMO, cores, espaco, raio } from '@/theme/tokens';

/** Marca de um dia: a cor desenha o ponto, o texto vai para o leitor de tela e a legenda. */
export type Marca = { cor: string; texto: string };

type Props = {
  mes: Mes;
  aoMudarMes: (mes: Mes) => void;
  marcas?: Record<string, Marca[]>;
  selecionado?: string | null;
  aoEscolher: (iso: string) => void;
  hoje: string;
  /** Legenda escrita: a cor nunca informa sozinha (RNF-03). */
  legenda?: Marca[];
};

/** Mês em grade, de domingo a sábado. Serve de calendário e de seletor de data. */
export function Calendario({ mes, aoMudarMes, marcas = {}, selecionado, aoEscolher, hoje, legenda }: Props) {
  const casas = gradeDoMes(mes);

  return (
    <View style={styles.caixa}>
      <Texto variante="destaque" accessibilityRole="header" style={styles.centro}>
        {tituloDoMes(mes)}
      </Texto>
      <View style={styles.navegacao}>
        <View style={styles.metade}>
          <BotaoGrande label="‹ Anterior" variante="secundario" onPress={() => aoMudarMes(mudarMes(mes, -1))} />
        </View>
        <View style={styles.metade}>
          <BotaoGrande label="Próximo ›" variante="secundario" onPress={() => aoMudarMes(mudarMes(mes, 1))} />
        </View>
      </View>

      <View style={styles.semana} importantForAccessibility="no-hide-descendants">
        {INICIAIS_DIA.map((letra, i) => (
          <Texto key={i} suave style={[styles.casa, styles.centro]}>
            {letra}
          </Texto>
        ))}
      </View>

      <View style={styles.grade}>
        {casas.map((iso, i) => {
          if (!iso) return <View key={`v${i}`} style={styles.casa} />;
          const dia = Number(iso.slice(8));
          const doDia = marcas[iso] ?? [];
          const escolhido = iso === selecionado;
          const ehHoje = iso === hoje;
          const descricao = [
            `${dia} de ${NOMES_MES[mes.mes - 1]}`,
            ehHoje ? 'hoje' : null,
            ...doDia.map((m) => m.texto),
          ]
            .filter(Boolean)
            .join(', ');
          return (
            <Pressable
              key={iso}
              accessibilityRole="button"
              accessibilityLabel={descricao}
              accessibilityState={{ selected: escolhido }}
              onPress={() => aoEscolher(iso)}
              style={[styles.casa, styles.dia, ehHoje && styles.hoje, escolhido && styles.escolhido]}
            >
              <Texto
                style={[
                  styles.centro,
                  { fontWeight: ehHoje || escolhido ? '700' : '400' },
                  escolhido && { color: cores.textoSobrePrimaria },
                ]}
              >
                {dia}
              </Texto>
              <View style={styles.pontos}>
                {doDia.slice(0, 3).map((m, j) => (
                  <View
                    key={j}
                    style={[
                      styles.ponto,
                      { backgroundColor: m.cor },
                      escolhido && { borderWidth: 1, borderColor: cores.textoSobrePrimaria },
                    ]}
                  />
                ))}
              </View>
            </Pressable>
          );
        })}
      </View>

      {legenda?.length ? (
        <View style={styles.legenda}>
          {legenda.map((item) => (
            <View key={item.texto} style={styles.itemLegenda}>
              <View style={[styles.pontoLegenda, { backgroundColor: item.cor }]} />
              <Texto>{item.texto}</Texto>
            </View>
          ))}
        </View>
      ) : null}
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
  centro: { textAlign: 'center' },
  navegacao: { flexDirection: 'row', gap: espaco.pequeno },
  metade: { flex: 1 },
  semana: { flexDirection: 'row' },
  grade: { flexDirection: 'row', flexWrap: 'wrap' },
  // A tela de 375pt não cabe 7 casas de 56pt: a altura fica em 56, a largura no que couber.
  casa: { width: `${100 / 7}%`, minHeight: ALVO_MINIMO },
  dia: { alignItems: 'center', justifyContent: 'center', borderRadius: 12, paddingVertical: 2 },
  hoje: { borderWidth: 2, borderColor: cores.primaria },
  escolhido: { backgroundColor: cores.primaria },
  pontos: { flexDirection: 'row', gap: 3, minHeight: 10, alignItems: 'center' },
  ponto: { width: 9, height: 9, borderRadius: 5 },
  legenda: { gap: espaco.pequeno },
  itemLegenda: { flexDirection: 'row', alignItems: 'center', gap: espaco.pequeno },
  pontoLegenda: { width: 18, height: 18, borderRadius: 9 },
});
