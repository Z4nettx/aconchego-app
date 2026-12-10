import { router } from 'expo-router';
import { BookOpen, CalendarDays, LayoutList, Plus, ShieldAlert } from 'lucide-react-native';
import { useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View, type ScrollViewInstance } from 'react-native';

import { Aviso } from '@/components/Aviso';
import { TelaComAbas } from '@/components/Abas';
import { BotaoGrande } from '@/components/BotaoGrande';
import { Calendario } from '@/components/Calendario';
import { Cartao } from '@/components/Cartao';
import { CartaoToque } from '@/components/CartaoToque';
import { Opcoes } from '@/components/Opcoes';
import { Selo } from '@/components/Selo';
import { IconeRedondo } from '@/components/IconeRedondo';
import { Texto } from '@/components/Texto';
import { TituloSecao } from '@/components/TituloSecao';
import { ICONE_CATEGORIA } from '@/features/contas/icones';
import { AVISO_GOLPE, PASSOS_COMO_PAGAR } from '@/content/comoPagar';
import {
  centavos,
  LEGENDA_PAGAMENTOS,
  marcasDePagamento,
  organizar,
  reais,
  rotuloCategoria,
  situacao,
  textoVencimento,
  type Fatura,
  type Ordem,
} from '@/features/contas/organizar';
import { useFaturas } from '@/features/contas/useFaturas';
import { useSessao } from '@/features/sessao/SessaoProvider';
import { hojeIso, mesDe, porExtenso } from '@/lib/datas';
import { cores, espaco, modulos } from '@/theme/tokens';

const { cor: COR, fundo: FUNDO } = modulos.contas;

const abrir = (f: Fatura) => router.push({ pathname: '/contas/[id]', params: { id: f.id } });

// RN-72 a RN-74: Visão geral (urgentes, demais, calendário de pagamentos) e Como pagar.
export default function Contas() {
  const idosoId = useSessao().sessao?.user.id ?? null;
  const { faturas, erro, recarregar } = useFaturas(idosoId);
  const hoje = hojeIso();
  const [ordem, setOrdem] = useState<Ordem>('urgencia');
  const [mes, setMes] = useState(mesDe(hoje));
  const [dia, setDia] = useState(hoje);
  const rolagem = useRef<ScrollViewInstance>(null);
  const posicaoCalendario = useRef(0);

  const visaoGeral = !faturas ? (
    erro ? (
      <>
        <Aviso texto={erro} />
        <BotaoGrande label="Tentar de novo" onPress={() => void recarregar()} />
      </>
    ) : (
      <Texto suave>Carregando...</Texto>
    )
  ) : (
    <VisaoGeral
      faturas={faturas}
      hoje={hoje}
      ordem={ordem}
      aoOrdenar={setOrdem}
      aoVerCalendario={() =>
        rolagem.current?.scrollTo({ y: posicaoCalendario.current, animated: true })
      }
      calendario={
        <View onLayout={(e) => (posicaoCalendario.current = e.nativeEvent.layout.y)} style={styles.bloco}>
          <TituloSecao titulo="Calendário de pagamentos" cor={COR} />
          <Calendario
            mes={mes}
            aoMudarMes={setMes}
            marcas={marcasDePagamento(faturas, hoje)}
            selecionado={dia}
            aoEscolher={setDia}
            hoje={hoje}
            cor={COR}
            legenda={Object.values(LEGENDA_PAGAMENTOS)}
          />
          <Texto variante="destaque" accessibilityLiveRegion="polite">
            {dia === hoje ? 'Hoje' : porExtenso(dia)}
          </Texto>
          {faturas.filter((f) => f.vencimento === dia).length === 0 ? (
            <Texto suave>Nenhuma conta vence neste dia.</Texto>
          ) : null}
          {faturas
            .filter((f) => f.vencimento === dia)
            .map((f) => (
              <CartaoFatura key={f.id} fatura={f} hoje={hoje} />
            ))}
        </View>
      }
    />
  );

  return (
    <TelaComAbas
      titulo="Contas e Faturas"
      cor={COR}
      aoVoltar={() => router.back()}
      paginas={[
        { titulo: 'Visão geral', Icone: LayoutList, conteudo: visaoGeral, rolagem },
        { titulo: 'Como pagar', Icone: BookOpen, conteudo: <ComoPagar /> },
      ]}
    />
  );
}

function CartaoFatura({ fatura: f, hoje }: { fatura: Fatura; hoje: string }) {
  const s = situacao(f, hoje);
  const valor = reais(centavos(f.valor));
  const vence = textoVencimento(f, hoje);
  return (
    <CartaoToque
      rotulo={`${f.descricao}, ${valor}, ${vence}, ${rotuloCategoria(f.categoria)}. Toque para ver.`}
      onPress={() => abrir(f)}
      alerta={s === 'vencida'}
      corDestaque={s === 'urgente' ? COR : undefined}
    >
      <View style={styles.linha}>
        <IconeRedondo
          Icone={ICONE_CATEGORIA[f.categoria]}
          cor={s === 'vencida' ? cores.perigo : COR}
          fundo={s === 'vencida' ? cores.superficie : FUNDO}
        />
        <View style={styles.flex}>
          <Texto variante="destaque" style={{ fontWeight: '700' }}>
            {f.descricao}
          </Texto>
          <Texto
            variante="pequeno"
            style={s === 'vencida' ? { color: cores.perigo, fontWeight: '700' } : { color: cores.textoSuave }}
          >
            {vence}
          </Texto>
        </View>
        <Texto variante="destaque" style={{ fontWeight: '700' }}>
          {valor}
        </Texto>
      </View>
      {s === 'paga' ? <Selo texto="Paga" tom="sucesso" /> : null}
    </CartaoToque>
  );
}

type PropsVisao = {
  faturas: Fatura[];
  hoje: string;
  ordem: Ordem;
  aoOrdenar: (ordem: Ordem) => void;
  aoVerCalendario: () => void;
  calendario: ReactNode;
};

function VisaoGeral({ faturas, hoje, ordem, aoOrdenar, aoVerCalendario, calendario }: PropsVisao) {
  const { urgentes, demais, pagas } = organizar(faturas, hoje, ordem);
  const [verPagas, setVerPagas] = useState(false);

  return (
    <>
      <BotaoGrande
        cor={COR}
        variante="secundario"
        icone={<CalendarDays size={22} color={COR} />}
        label="Calendário de pagamentos"
        onPress={aoVerCalendario}
      />

      <TituloSecao
        titulo="Urgentes"
        cor={COR}
        acao={{ rotulo: 'Adicionar conta', Icone: Plus, aoTocar: () => router.push('/contas/nova') }}
      />
      {urgentes.length === 0 ? (
        <Texto suave>Nenhuma conta vencida ou vencendo nos próximos 5 dias.</Texto>
      ) : null}
      {urgentes.map((f) => (
        <CartaoFatura key={f.id} fatura={f} hoje={hoje} />
      ))}

      <TituloSecao titulo="Demais contas" cor={COR} />
      <View style={styles.bloco}>
        <Texto variante="pequeno" suave>
          Mostrar por
        </Texto>
        <Opcoes
          cor={COR}
          opcoes={[
            { valor: 'urgencia', rotulo: 'Data de vencimento' },
            { valor: 'categoria', rotulo: 'Tipo de conta' },
          ]}
          marcadas={[ordem]}
          aoTocar={aoOrdenar}
        />
      </View>
      {demais.every((g) => g.faturas.length === 0) ? <Texto suave>Nenhuma outra conta a pagar.</Texto> : null}
      {demais.map((grupo) => (
        <View key={grupo.titulo ?? 'todas'} style={styles.bloco}>
          {grupo.titulo ? (
            <Texto variante="destaque" accessibilityRole="header">
              {grupo.titulo}
            </Texto>
          ) : null}
          {grupo.faturas.map((f) => (
            <CartaoFatura key={f.id} fatura={f} hoje={hoje} />
          ))}
        </View>
      ))}

      {pagas.length ? (
        <>
          <BotaoGrande
            label={verPagas ? 'Esconder as pagas deste mês' : `Ver as pagas deste mês (${pagas.length})`}
            cor={COR}
            variante="secundario"
            onPress={() => setVerPagas(!verPagas)}
          />
          {verPagas ? pagas.map((f) => <CartaoFatura key={f.id} fatura={f} hoje={hoje} />) : null}
        </>
      ) : null}

      {calendario}
    </>
  );
}

function ComoPagar() {
  return (
    <>
      <TituloSecao titulo="Como pagar uma conta" cor={COR} />
      <Texto>
        Você paga pelo aplicativo do seu banco. O Aconchego não paga nada e nunca pede senha.
      </Texto>
      {PASSOS_COMO_PAGAR.map((passo, i) => (
        <Cartao key={passo.titulo}>
          <View style={styles.linha}>
            <View style={styles.numero} accessibilityElementsHidden importantForAccessibility="no">
              <Texto variante="destaque" style={{ color: cores.textoSobrePrimaria }}>
                {i + 1}
              </Texto>
            </View>
            <Texto variante="destaque" style={styles.flex}>
              {`Passo ${i + 1}: ${passo.titulo}`}
            </Texto>
          </View>
          <Texto>{passo.texto}</Texto>
        </Cartao>
      ))}
      <Cartao corDestaque={cores.perigo}>
        <View style={styles.linha}>
          <ShieldAlert size={26} color={cores.perigo} />
          <Texto variante="destaque" style={{ color: cores.perigo, fontWeight: '700' }}>
            Cuidado com golpes
          </Texto>
        </View>
        <Texto>{AVISO_GOLPE}</Texto>
      </Cartao>
    </>
  );
}

const styles = StyleSheet.create({
  bloco: { gap: espaco.pequeno },
  linha: { flexDirection: 'row', alignItems: 'center', gap: espaco.medio },
  flex: { flex: 1 },
  numero: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COR,
  },
});
