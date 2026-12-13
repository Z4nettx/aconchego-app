import { router } from 'expo-router';
import { Receipt } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/Aviso';
import { BotaoGrande } from '@/components/BotaoGrande';
import { CartaoToque } from '@/components/CartaoToque';
import { IconeAdicionar } from '@/components/IconeAdicionar';
import { IconeRedondo } from '@/components/IconeRedondo';
import { Selo } from '@/components/Selo';
import { Texto } from '@/components/Texto';
import { cores, espaco, modulos } from '@/theme/tokens';

import { ICONE_CATEGORIA } from './icones';
import { centavos, reais, rotuloCategoria, situacao, textoVencimento, type Fatura } from './organizar';
import type { useFaturas } from './useFaturas';

const { cor: COR, fundo: FUNDO } = modulos.contas;

const abrir = (f: Fatura) => router.push({ pathname: '/contas/[id]', params: { id: f.id } });

/** Botão "Adicionar uma conta", com o recibo e o sinal de mais. */
export function BotaoAdicionarConta() {
  return (
    <BotaoGrande
      cor={COR}
      icone={<IconeAdicionar Icone={Receipt} cor={cores.textoSobrePrimaria} fundo={COR} />}
      label="Adicionar uma conta"
      onPress={() => router.push('/contas/nova')}
    />
  );
}

/** Carregando e erro; o conteúdo só aparece quando as contas chegaram. */
export function PortaoFaturas({
  contas,
  children,
}: {
  contas: ReturnType<typeof useFaturas>;
  children: (faturas: Fatura[]) => ReactNode;
}) {
  const { faturas, erro, recarregar } = contas;
  if (faturas) return <>{children(faturas)}</>;
  return erro ? (
    <>
      <Aviso texto={erro} />
      <BotaoGrande label="Tentar de novo" cor={COR} onPress={() => void recarregar()} />
    </>
  ) : (
    <Texto suave>Carregando...</Texto>
  );
}

/** Selo escrito da urgência: a cor sozinha não informa (RNF-05). */
function seloDaFatura(f: Fatura, hoje: string) {
  const s = situacao(f, hoje);
  if (s === 'paga') return <Selo texto="Paga" tom="sucesso" />;
  if (s === 'vencida') return <Selo texto="Atrasada" cor={cores.perigo} />;
  if (s === 'urgente') return <Selo texto="Urgente" cor={COR} />;
  return null;
}

export function CartaoFatura({ fatura: f, hoje }: { fatura: Fatura; hoje: string }) {
  const s = situacao(f, hoje);
  const valor = reais(centavos(f.valor));
  const vence = textoVencimento(f, hoje);
  const estado = s === 'vencida' ? 'Atrasada, ' : s === 'urgente' ? 'Urgente, ' : '';
  return (
    <CartaoToque
      rotulo={`${estado}${f.descricao}, ${valor}, ${vence}, ${rotuloCategoria(f.categoria)}. Toque para ver.`}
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
      {seloDaFatura(f, hoje)}
    </CartaoToque>
  );
}

const styles = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', gap: espaco.medio },
  flex: { flex: 1 },
});
