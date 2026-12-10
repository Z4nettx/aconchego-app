import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { BotaoIcone } from '@/components/BotaoIcone';
import { Cartao } from '@/components/Cartao';
import { Texto } from '@/components/Texto';
import { gradeDoMes, INICIAIS_DIA, mudarMes, NOMES_MES, tituloDoMes, type Mes } from '@/lib/datas';
import { useCorDoModulo } from '@/theme/CorDoModulo';
import { cores, espaco } from '@/theme/tokens';

/** Marca de um dia: a cor desenha o ponto, o texto vai para o leitor de tela e a legenda. */
export type Marca = {
  cor: string;
  texto: string;
  /** Borda escura para cor clara (amarelo) aparecer sobre o branco (3:1, RNF-03). */
  contorno?: string;
};

type Props = {
  mes: Mes;
  aoMudarMes: (mes: Mes) => void;
  marcas?: Record<string, Marca[]>;
  selecionado?: string | null;
  aoEscolher: (iso: string) => void;
  hoje: string;
  /** Cor do dia escolhido (a do módulo). */
  cor?: string;
  /** Legenda escrita: a cor nunca informa sozinha (RNF-03). */
  legenda?: Marca[];
};

/** Mês em grade, de domingo a sábado. Serve de calendário e de seletor de data. */
export function Calendario({
  mes,
  aoMudarMes,
  marcas = {},
  selecionado,
  aoEscolher,
  hoje,
  cor: corPropria,
  legenda,
}: Props) {
  const doModulo = useCorDoModulo().cor;
  const cor = corPropria ?? doModulo;
  const casas = gradeDoMes(mes);

  return (
    <Cartao style={styles.cartao}>
      <View style={styles.cabecalho}>
        <BotaoIcone Icone={ChevronLeft} rotulo="Mês anterior" onPress={() => aoMudarMes(mudarMes(mes, -1))} />
        <Texto
          variante="destaque"
          accessibilityRole="header"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          style={styles.mes}
        >
          {tituloDoMes(mes)}
        </Texto>
        <BotaoIcone Icone={ChevronRight} rotulo="Próximo mês" onPress={() => aoMudarMes(mudarMes(mes, 1))} />
      </View>

      <View style={styles.linha} importantForAccessibility="no-hide-descendants">
        {INICIAIS_DIA.map((letra, i) => (
          <Texto key={i} variante="pequeno" suave style={[styles.semana, styles.centro]}>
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
          const descricao = [`${dia} de ${NOMES_MES[mes.mes - 1]}`, ehHoje ? 'hoje' : null, ...doDia.map((m) => m.texto)]
            .filter(Boolean)
            .join(', ');
          return (
            <Pressable
              key={iso}
              accessibilityRole="button"
              accessibilityLabel={descricao}
              accessibilityState={{ selected: escolhido }}
              onPress={() => aoEscolher(iso)}
              style={styles.casa}
            >
              <View
                style={[
                  styles.circulo,
                  ehHoje && { borderColor: cor, borderWidth: 2 },
                  escolhido && { backgroundColor: cor, borderColor: cor },
                ]}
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
              </View>
              <View style={styles.pontos}>
                {doDia.slice(0, 3).map((m, j) => (
                  <View
                    key={j}
                    style={[styles.ponto, { backgroundColor: m.cor }, m.contorno ? { borderWidth: 1.5, borderColor: m.contorno } : null]}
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
              <View
                style={[
                  styles.pontoLegenda,
                  { backgroundColor: item.cor },
                  item.contorno ? { borderWidth: 2, borderColor: item.contorno } : null,
                ]}
              />
              <Texto variante="pequeno">{item.texto}</Texto>
            </View>
          ))}
        </View>
      ) : null}
    </Cartao>
  );
}

const styles = StyleSheet.create({
  cartao: { paddingHorizontal: espaco.pequeno, gap: espaco.medio },
  cabecalho: { flexDirection: 'row', alignItems: 'center', gap: espaco.pequeno },
  mes: { flex: 1, textAlign: 'center' },
  centro: { textAlign: 'center' },
  linha: { flexDirection: 'row' },
  semana: { width: `${100 / 7}%` },
  grade: { flexDirection: 'row', flexWrap: 'wrap', rowGap: espaco.minimo },
  // Sete casas de 56pt não cabem numa tela de 375pt: a altura fica em 56 e a largura no que couber.
  casa: { width: `${100 / 7}%`, minHeight: 56, alignItems: 'center', justifyContent: 'flex-start' },
  circulo: {
    minWidth: 38,
    minHeight: 38,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  pontos: { flexDirection: 'row', gap: 3, height: 10, alignItems: 'center', marginTop: 2 },
  ponto: { width: 9, height: 9, borderRadius: 5 },
  legenda: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: espaco.medio,
    rowGap: espaco.pequeno,
    paddingHorizontal: espaco.pequeno,
  },
  itemLegenda: { flexDirection: 'row', alignItems: 'center', gap: espaco.pequeno },
  pontoLegenda: { width: 14, height: 14, borderRadius: 7 },
});
