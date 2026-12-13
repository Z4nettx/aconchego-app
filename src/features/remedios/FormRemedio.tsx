import { Check, Clock, Droplets, Package, Pill, X } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { StyleSheet, View, type TextInputInstance } from 'react-native';

import { Aviso } from '@/components/Aviso';
import { BotaoGrande } from '@/components/BotaoGrande';
import { Campo } from '@/components/Campo';
import { CampoHorario } from '@/components/CampoHorario';
import { Cartao } from '@/components/Cartao';
import { IconeAdicionar } from '@/components/IconeAdicionar';
import { Opcoes } from '@/components/Opcoes';
import { Texto } from '@/components/Texto';
import { completa, DIAS_CURTOS, diasEntre, horaCurta, somarDias } from '@/lib/datas';
import { cores, espaco, modulos } from '@/theme/tokens';

import {
  formatarMassa,
  PERGUNTA_QUANTIDADE,
  ROTULO_TIPO,
  textoDose,
  type Medicamento,
  type TipoRemedio,
} from './agenda';

export type ValoresRemedio = Pick<
  Medicamento,
  'nome' | 'tipo' | 'quantidade' | 'massa_mg' | 'instrucoes' | 'horarios' | 'dias_semana' | 'fim'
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

const COR = modulos.remedios.cor;
const TODOS = [1, 2, 3, 4, 5, 6, 7];
const ICONE_TIPO = { comprimido: Pill, gotas: Droplets, po: Package } as const;

/** "1,5" vira 1.5; o que não for número positivo vira null. */
export function lerNumero(texto: string, inteiro = false): number | null {
  const limpo = texto.trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(limpo)) return null;
  const n = Number(limpo);
  if (n <= 0 || (inteiro && !Number.isInteger(n))) return null;
  return n;
}

type Erros = Partial<Record<'nome' | 'quantidade' | 'massa' | 'horarios' | 'dias' | 'quantosDias', string>>;

/** Cadastro e edição de remédio, todos os campos numa tela (RN-13, RN-76). */
export function FormRemedio({ inicio, inicial, enviando, erro, aoSalvar, aoCancelar }: Props) {
  const [nome, setNome] = useState(inicial?.nome ?? '');
  const [tipo, setTipo] = useState<TipoRemedio>(inicial?.tipo ?? 'comprimido');
  const [quantidade, setQuantidade] = useState(
    inicial?.quantidade != null ? String(Number(inicial.quantidade)).replace('.', ',') : '1',
  );
  const [massa, setMassa] = useState(inicial?.massa_mg ? String(inicial.massa_mg) : '');
  const [instrucoes, setInstrucoes] = useState(inicial?.instrucoes ?? '');
  const [horarios, setHorarios] = useState<string[]>(inicial ? inicial.horarios.map(horaCurta) : ['08:00']);
  const [todosOsDias, setTodosOsDias] = useState(!inicial || inicial.dias_semana.length === 7);
  const [dias, setDias] = useState<number[]>(inicial?.dias_semana ?? TODOS);
  const [continuo, setContinuo] = useState(!inicial?.fim);
  const [quantosDias, setQuantosDias] = useState(inicial?.fim ? String(diasEntre(inicio, inicial.fim) + 1) : '7');
  const [erros, setErros] = useState<Erros>({});

  const refQuantidade = useRef<TextInputInstance>(null);
  const refMassa = useRef<TextInputInstance>(null);
  const refInstrucoes = useRef<TextInputInstance>(null);

  const qtd = lerNumero(quantidade, tipo === 'gotas');
  const mg = tipo === 'comprimido' && massa.trim() ? lerNumero(massa, true) : null;
  const nDias = lerNumero(quantosDias, true);
  const fim = continuo || !nDias ? null : somarDias(inicio, nDias - 1);
  const diasFinais = todosOsDias ? TODOS : [...dias].sort();
  const legadoSemTipo = inicial && !inicial.tipo && inicial.dosagem;

  const salvar = () => {
    const novos: Erros = {};
    if (!nome.trim()) novos.nome = 'Escreva o nome do remédio.';
    if (!qtd) novos.quantidade = tipo === 'gotas' ? 'Escreva um número inteiro, como 10.' : 'Escreva um número, como 1 ou 0,5.';
    if (tipo === 'comprimido' && massa.trim() && !mg) novos.massa = 'Escreva só o número de mg, como 500.';
    if (new Set(horarios).size !== horarios.length) novos.horarios = 'Há dois horários iguais. Mude ou tire um.';
    if (!diasFinais.length) novos.dias = 'Escolha pelo menos um dia.';
    if (!continuo && (!nDias || nDias > 365)) novos.quantosDias = 'Escreva quantos dias, de 1 a 365.';
    setErros(novos);
    if (Object.keys(novos).length || !qtd) return;
    aoSalvar({
      nome: nome.trim(),
      tipo,
      quantidade: qtd,
      massa_mg: mg,
      instrucoes: instrucoes.trim() || null,
      horarios: [...horarios].sort(),
      dias_semana: diasFinais,
      fim,
    });
  };

  return (
    <View style={styles.form}>
      <Campo
        rotulo="Nome do remédio"
        placeholder="Escreva o nome do remédio aqui"
        value={nome}
        onChangeText={setNome}
        maxLength={80}
        erro={erros.nome}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => refQuantidade.current?.focus()}
      />

      <View style={styles.grupo}>
        <Texto variante="destaque">Como é o remédio?</Texto>
        <Opcoes
          cor={COR}
          opcoes={(['comprimido', 'gotas', 'po'] as const).map((t) => ({
            valor: t,
            rotulo: ROTULO_TIPO[t],
            Icone: ICONE_TIPO[t],
          }))}
          marcadas={[tipo]}
          aoTocar={setTipo}
        />
        {legadoSemTipo ? <Texto variante="pequeno" suave>Antes estava escrito: {inicial.dosagem}</Texto> : null}
      </View>

      <Campo
        ref={refQuantidade}
        rotulo={PERGUNTA_QUANTIDADE[tipo]}
        placeholder="Digite a quantidade aqui"
        value={quantidade}
        onChangeText={setQuantidade}
        keyboardType="decimal-pad"
        maxLength={6}
        erro={erros.quantidade}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => (tipo === 'comprimido' ? refMassa : refInstrucoes).current?.focus()}
      />

      {tipo === 'comprimido' ? (
        <View style={styles.grupo}>
          <Campo
            ref={refMassa}
            rotulo="Quantos mg tem cada comprimido?"
            placeholder="Digite os mg aqui, como 500"
            ajuda="Está escrito na caixa, como 500 mg. Se não souber, deixe em branco."
            value={massa}
            onChangeText={setMassa}
            keyboardType="number-pad"
            maxLength={6}
            erro={erros.massa}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => refInstrucoes.current?.focus()}
          />
          {mg && mg >= 1000 ? <Texto style={{ color: COR }}>Isso é {formatarMassa(mg)}.</Texto> : null}
        </View>
      ) : null}

      <Campo
        ref={refInstrucoes}
        rotulo="Algum cuidado? (opcional)"
        placeholder="Escreva o cuidado aqui, se tiver"
        ajuda="Por exemplo: em jejum, ou depois do almoço."
        value={instrucoes}
        onChangeText={setInstrucoes}
        maxLength={200}
        returnKeyType="done"
      />

      <View style={styles.grupo}>
        <Texto variante="destaque">Em que horários?</Texto>
        <Texto variante="pequeno" suave>Toque no horário para mudar.</Texto>
        <View style={styles.horarios}>
          {horarios.map((h, i) => (
            <CampoHorario
              key={i}
              rotulo={`Horário ${i + 1}`}
              valor={h}
              cor={COR}
              aoMudar={(novo) => setHorarios(horarios.map((x, j) => (j === i ? novo : x)))}
              aoTirar={horarios.length > 1 ? () => setHorarios(horarios.filter((_, j) => j !== i)) : undefined}
            />
          ))}
        </View>
        {horarios.length < 8 ? (
          <BotaoGrande
            label="Adicionar outro horário"
            variante="secundario"
            icone={<IconeAdicionar Icone={Clock} cor={COR} fundo={cores.superficie} />}
            onPress={() => setHorarios([...horarios, '12:00'])}
          />
        ) : null}
        <Aviso texto={erros.horarios ?? null} />
      </View>

      <View style={styles.grupo}>
        <Texto variante="destaque">Em que dias?</Texto>
        <Opcoes
          cor={COR}
          opcoes={[
            { valor: 'todos', rotulo: 'Todos os dias' },
            { valor: 'alguns', rotulo: 'Alguns dias' },
          ]}
          marcadas={[todosOsDias ? 'todos' : 'alguns']}
          aoTocar={(v) => setTodosOsDias(v === 'todos')}
        />
        {todosOsDias ? null : (
          <Opcoes
            multipla
            cor={COR}
            opcoes={DIAS_CURTOS.map((rotulo, i) => ({ valor: i + 1, rotulo }))}
            marcadas={dias}
            aoTocar={(d) => setDias(dias.includes(d) ? dias.filter((x) => x !== d) : [...dias, d])}
          />
        )}
        <Aviso texto={erros.dias ?? null} />
      </View>

      <View style={styles.grupo}>
        <Texto variante="destaque">Até quando?</Texto>
        <Opcoes
          cor={COR}
          opcoes={[
            { valor: 'continuo', rotulo: 'Uso contínuo' },
            { valor: 'dias', rotulo: 'Por alguns dias' },
          ]}
          marcadas={[continuo ? 'continuo' : 'dias']}
          aoTocar={(v) => setContinuo(v === 'continuo')}
        />
        {continuo ? null : (
          <Campo
            rotulo="Por quantos dias?"
            placeholder="Digite o número de dias aqui"
            value={quantosDias}
            onChangeText={setQuantosDias}
            keyboardType="number-pad"
            maxLength={3}
            erro={erros.quantosDias}
            ajuda={fim ? `Último dia: ${completa(fim)}` : undefined}
          />
        )}
      </View>

      {nome.trim() && qtd ? (
        <Cartao corDestaque={COR}>
          <Texto variante="pequeno" suave>Vai ficar assim</Texto>
          <Texto variante="destaque">{nome.trim()}</Texto>
          <Texto>{textoDose({ tipo, quantidade: qtd, massa_mg: mg, dosagem: null })}</Texto>
          <Texto>{[...horarios].sort().join(', ')}</Texto>
        </Cartao>
      ) : null}

      <Aviso texto={erro} />
      <BotaoGrande label={enviando ? 'Salvando...' : 'Salvar este remédio'} Icone={Check} desabilitado={enviando} onPress={salvar} />
      <BotaoGrande label="Cancelar e voltar" Icone={X} variante="secundario" onPress={aoCancelar} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: espaco.grande },
  grupo: { gap: espaco.pequeno },
  horarios: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.pequeno },
});
