import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BotaoGrande } from '@/components/BotaoGrande';
import { Opcoes } from '@/components/Opcoes';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { TituloSecao } from '@/components/TituloSecao';
import { organizar, type Ordem } from '@/features/contas/organizar';
import { BotaoAdicionarConta, CartaoFatura, PortaoFaturas } from '@/features/contas/Partes';
import { useFaturas } from '@/features/contas/useFaturas';
import { useSessao } from '@/features/sessao/SessaoProvider';
import { hojeIso } from '@/lib/datas';
import { espaco, modulos } from '@/theme/tokens';

const { cor: COR } = modulos.contas;

// RN-72: urgentes, demais contas com ordenação e as pagas do mês, recolhidas.
export default function TodasAsContas() {
  const idosoId = useSessao().sessao?.user.id ?? null;
  const contas = useFaturas(idosoId);
  const hoje = hojeIso();
  const [ordem, setOrdem] = useState<Ordem>('urgencia');
  const [verPagas, setVerPagas] = useState(false);

  return (
    <Tela
      titulo="Todas as contas"
      subtitulo="Toque numa conta para ver os detalhes ou marcar como paga. Para voltar, toque em Voltar, lá em cima."
      aoVoltar={() => router.back()}
    >
      <BotaoAdicionarConta />
      <PortaoFaturas contas={contas}>
        {(faturas) => {
          const { urgentes, demais, pagas } = organizar(faturas, hoje, ordem);
          return (
            <>
              {urgentes.length ? (
                <>
                  <TituloSecao titulo={`Urgentes (${urgentes.length})`} />
                  <Texto variante="pequeno" suave>
                    Atrasadas ou que vencem nos próximos 5 dias.
                  </Texto>
                  {urgentes.map((f) => (
                    <CartaoFatura key={f.id} fatura={f} hoje={hoje} />
                  ))}
                </>
              ) : null}

              <TituloSecao titulo="Outras contas a pagar" />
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
                  aoTocar={setOrdem}
                />
              </View>
              {demais.every((g) => g.faturas.length === 0) ? (
                <Texto suave>Nenhuma outra conta a pagar.</Texto>
              ) : null}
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
                  <TituloSecao titulo={`Pagas neste mês (${pagas.length})`} />
                  <BotaoGrande
                    label={verPagas ? 'Esconder as contas pagas' : 'Mostrar as contas pagas'}
                    cor={COR}
                    variante="secundario"
                    onPress={() => setVerPagas(!verPagas)}
                  />
                  {verPagas ? pagas.map((f) => <CartaoFatura key={f.id} fatura={f} hoje={hoje} />) : null}
                </>
              ) : null}
            </>
          );
        }}
      </PortaoFaturas>
    </Tela>
  );
}

const styles = StyleSheet.create({
  bloco: { gap: espaco.pequeno },
});
