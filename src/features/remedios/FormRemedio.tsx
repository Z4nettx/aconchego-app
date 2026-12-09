import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BotaoGrande } from '@/components/BotaoGrande';
import { Campo } from '@/components/Campo';
import { Cartao } from '@/components/Cartao';
import { Opcoes } from '@/components/Opcoes';
import { Passos } from '@/components/Passos';
import { Texto } from '@/components/Texto';
import { completa, DIAS_CURTOS, diasEntre, horaCurta, somarDias } from '@/lib/datas';
import { cores, espaco } from '@/theme/tokens';

import { textoDosDias, type Medicamento } from './agenda';
import { SeletorHorario } from './SeletorHorario';

export type ValoresRemedio = Pick<
  Medicamento,
  'nome' | 'dosagem' | 'instrucoes' | 'horarios' | 'dias_semana' | 'fim'
>;

type Props = {
  /** Data de início: hoje para remédio novo, a gravada para o que já existe. */
  inicio: string;
  inicial?: Medicamento;
  enviando: boolean;
  erro: string | null;
  aoSalvar: (valores: ValoresRemedio) => void;
  aoCancelar: () => void;
};

const TODOS = [1, 2, 3, 4, 5, 6, 7];

/** Cadastro e edição de remédio, um campo por passo (RN-13). */
export function FormRemedio({ inicio, inicial, enviando, erro, aoSalvar, aoCancelar }: Props) {
  const [nome, setNome] = useState(inicial?.nome ?? '');
  const [dosagem, setDosagem] = useState(inicial?.dosagem ?? '');
  const [instrucoes, setInstrucoes] = useState(inicial?.instrucoes ?? '');
  const [horarios, setHorarios] = useState<string[]>(
    inicial ? inicial.horarios.map(horaCurta) : ['08:00'],
  );
  const [dias, setDias] = useState<number[]>(inicial?.dias_semana ?? TODOS);
  const [todosOsDias, setTodosOsDias] = useState(dias.length === 7);
  const [continuo, setContinuo] = useState(!inicial?.fim);
  const [quantosDias, setQuantosDias] = useState(
    inicial?.fim ? diasEntre(inicio, inicial.fim) + 1 : 7,
  );

  const diasFinais = todosOsDias ? TODOS : [...dias].sort();
  const fim = continuo ? null : somarDias(inicio, quantosDias - 1);

  const passos = [
    {
      titulo: 'Qual é o remédio?',
      conteudo: <Campo rotulo="Nome do remédio" value={nome} onChangeText={setNome} maxLength={80} autoFocus />,
      validar: () => (nome.trim() ? null : 'Escreva o nome do remédio.'),
    },
    {
      titulo: 'Quanto tomar?',
      ajuda: 'Por exemplo: 1 comprimido de 50mg.',
      conteudo: <Campo rotulo="Quantidade" value={dosagem} onChangeText={setDosagem} maxLength={80} />,
      validar: () => (dosagem.trim() ? null : 'Escreva quanto tomar.'),
    },
    {
      titulo: 'Algum cuidado?',
      ajuda: 'Por exemplo: em jejum, ou depois do almoço. Se não tiver, toque em Continuar.',
      conteudo: (
        <Campo rotulo="Cuidado (opcional)" value={instrucoes} onChangeText={setInstrucoes} maxLength={200} />
      ),
    },
    {
      titulo: 'Em que horários?',
      conteudo: (
        <View style={styles.lista}>
          {horarios.map((h, i) => (
            <View key={i} style={styles.lista}>
              <SeletorHorario
                rotulo={horarios.length > 1 ? `${i + 1}º horário` : 'Horário'}
                valor={h}
                aoMudar={(novo) => setHorarios(horarios.map((x, j) => (j === i ? novo : x)))}
              />
              {horarios.length > 1 ? (
                <BotaoGrande
                  label={`Tirar o ${i + 1}º horário`}
                  variante="secundario"
                  onPress={() => setHorarios(horarios.filter((_, j) => j !== i))}
                />
              ) : null}
            </View>
          ))}
          {horarios.length < 8 ? (
            <BotaoGrande
              label="Adicionar outro horário"
              onPress={() => setHorarios([...horarios, '12:00'])}
            />
          ) : null}
        </View>
      ),
      validar: () =>
        new Set(horarios).size === horarios.length ? null : 'Há dois horários iguais. Mude ou tire um.',
    },
    {
      titulo: 'Em que dias?',
      conteudo: (
        <View style={styles.lista}>
          <Opcoes
            opcoes={[
              { valor: 'todos', rotulo: 'Todos os dias' },
              { valor: 'alguns', rotulo: 'Só em alguns dias' },
            ]}
            marcadas={[todosOsDias ? 'todos' : 'alguns']}
            aoTocar={(v) => setTodosOsDias(v === 'todos')}
          />
          {todosOsDias ? null : (
            <Opcoes
              multipla
              emLinha
              opcoes={DIAS_CURTOS.map((rotulo, i) => ({ valor: i + 1, rotulo }))}
              marcadas={dias}
              aoTocar={(d) => setDias(dias.includes(d) ? dias.filter((x) => x !== d) : [...dias, d])}
            />
          )}
        </View>
      ),
      validar: () => (diasFinais.length ? null : 'Escolha pelo menos um dia.'),
    },
    {
      titulo: 'Até quando?',
      conteudo: (
        <View style={styles.lista}>
          <Opcoes
            opcoes={[
              { valor: 'continuo', rotulo: 'Uso contínuo, sem data para acabar' },
              { valor: 'dias', rotulo: 'Por alguns dias' },
            ]}
            marcadas={[continuo ? 'continuo' : 'dias']}
            aoTocar={(v) => setContinuo(v === 'continuo')}
          />
          {continuo ? null : (
            <Cartao>
              <Texto style={styles.numero} accessibilityLiveRegion="polite">
                {quantosDias} {quantosDias === 1 ? 'dia' : 'dias'}
              </Texto>
              <View style={styles.linha}>
                <View style={styles.metade}>
                  <BotaoGrande
                    label="- 1 dia"
                    variante="secundario"
                    onPress={() => setQuantosDias(Math.max(1, quantosDias - 1))}
                  />
                </View>
                <View style={styles.metade}>
                  <BotaoGrande
                    label="+ 1 dia"
                    variante="secundario"
                    onPress={() => setQuantosDias(Math.min(365, quantosDias + 1))}
                  />
                </View>
              </View>
              {fim ? <Texto>Último dia: {completa(fim)}</Texto> : null}
            </Cartao>
          )}
        </View>
      ),
    },
    {
      titulo: 'Confira',
      conteudo: (
        <Cartao destaque>
          <Texto variante="destaque">{nome.trim()}</Texto>
          <Texto>{dosagem.trim()}</Texto>
          {instrucoes.trim() ? <Texto>{instrucoes.trim()}</Texto> : null}
          <Texto>Horários: {[...horarios].sort().join(', ')}</Texto>
          <Texto>{textoDosDias(diasFinais)}</Texto>
          <Texto>{fim ? `Até ${completa(fim)}` : 'Uso contínuo'}</Texto>
        </Cartao>
      ),
    },
  ];

  return (
    <Passos
      passos={passos}
      rotuloConcluir="Salvar remédio"
      enviando={enviando}
      erro={erro}
      aoCancelar={aoCancelar}
      aoConcluir={() =>
        aoSalvar({
          nome: nome.trim(),
          dosagem: dosagem.trim(),
          instrucoes: instrucoes.trim() || null,
          horarios: [...horarios].sort(),
          dias_semana: diasFinais,
          fim,
        })
      }
    />
  );
}

const styles = StyleSheet.create({
  lista: { gap: espaco.medio },
  linha: { flexDirection: 'row', gap: espaco.pequeno },
  metade: { flex: 1 },
  numero: { fontSize: 36, lineHeight: 48, fontWeight: '700', textAlign: 'center', color: cores.primaria },
});
