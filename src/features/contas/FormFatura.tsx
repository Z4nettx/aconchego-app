import { Check, X } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { StyleSheet, View, type TextInputInstance } from 'react-native';

import { Aviso } from '@/components/Aviso';
import { BotaoGrande } from '@/components/BotaoGrande';
import { Calendario } from '@/components/Calendario';
import { Campo } from '@/components/Campo';
import { Opcoes } from '@/components/Opcoes';
import { Texto } from '@/components/Texto';
import { mesDe, porExtenso } from '@/lib/datas';
import { espaco, modulos } from '@/theme/tokens';

import { ICONE_CATEGORIA } from './icones';
import { CATEGORIAS, centavos, lerReais, reais, type Categoria, type Fatura } from './organizar';
import type { ValoresFatura } from './useFaturas';

type Props = {
  hoje: string;
  inicial?: Fatura;
  enviando: boolean;
  erro: string | null;
  aoSalvar: (valores: ValoresFatura) => void;
  aoCancelar: () => void;
};

const COR = modulos.contas.cor;

/** Conta a pagar numa tela só (RN-21, RN-22, RN-73, RN-76). O app não pede código de pagamento. */
export function FormFatura({ hoje, inicial, enviando, erro, aoSalvar, aoCancelar }: Props) {
  const [descricao, setDescricao] = useState(inicial?.descricao ?? '');
  const [valor, setValor] = useState(inicial ? reais(centavos(inicial.valor)).replace('R$ ', '') : '');
  const [categoria, setCategoria] = useState<Categoria>(inicial?.categoria ?? 'luz');
  const [vencimento, setVencimento] = useState(inicial?.vencimento ?? hoje);
  const [mes, setMes] = useState(mesDe(inicial?.vencimento ?? hoje));
  const [recorrente, setRecorrente] = useState(inicial?.recorrente ?? true);
  const [erros, setErros] = useState<{ descricao?: string; valor?: string }>({});
  const refValor = useRef<TextInputInstance>(null);
  const emCentavos = lerReais(valor);

  const salvar = () => {
    const novos = {
      descricao: descricao.trim() ? undefined : 'Escreva o nome da conta.',
      valor: emCentavos ? undefined : 'Escreva o valor, por exemplo 150,75.',
    };
    setErros(novos);
    if (novos.descricao || novos.valor || !emCentavos) return;
    aoSalvar({ descricao: descricao.trim(), categoria, centavos: emCentavos, vencimento, recorrente });
  };

  return (
    <View style={styles.form}>
      <Campo
        rotulo="Que conta é essa?"
        placeholder="Escreva o nome da conta aqui"
        ajuda="Por exemplo: Conta de luz, ou Compras do mês."
        value={descricao}
        onChangeText={setDescricao}
        maxLength={80}
        erro={erros.descricao}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => refValor.current?.focus()}
      />
      <View style={styles.grupo}>
        <Campo
          ref={refValor}
          rotulo="Qual o valor, em reais?"
          placeholder="Digite o valor aqui, como 150,75"
          ajuda="Por exemplo: 150,75."
          value={valor}
          onChangeText={setValor}
          keyboardType="decimal-pad"
          maxLength={14}
          erro={erros.valor}
          returnKeyType="done"
        />
        {emCentavos ? <Texto style={{ color: COR }}>{reais(emCentavos)}</Texto> : null}
      </View>
      <View style={styles.grupo}>
        <Texto variante="destaque">De que tipo?</Texto>
        <Opcoes
          cor={COR}
          colunas={2}
          opcoes={CATEGORIAS.map((c) => ({ ...c, rotulo: c.rotulo.split(' (')[0], Icone: ICONE_CATEGORIA[c.valor] }))}
          marcadas={[categoria]}
          aoTocar={setCategoria}
        />
      </View>
      <View style={styles.grupo}>
        <Texto variante="destaque">Vem todo mês?</Texto>
        <Opcoes
          cor={COR}
          opcoes={[
            { valor: 'sim', rotulo: 'Sim, todo mês' },
            { valor: 'nao', rotulo: 'Só esta vez' },
          ]}
          marcadas={[recorrente ? 'sim' : 'nao']}
          aoTocar={(v) => setRecorrente(v === 'sim')}
        />
        {recorrente ? (
          <Texto variante="pequeno" suave>
            Quando você marcar como paga, a do mês seguinte já aparece.
          </Texto>
        ) : null}
      </View>
      <View style={styles.grupo}>
        <Texto variante="destaque">Quando vence?</Texto>
        <Calendario
          mes={mes}
          aoMudarMes={setMes}
          selecionado={vencimento}
          aoEscolher={setVencimento}
          hoje={hoje}
          cor={COR}
        />
        <Texto style={{ color: COR }}>Vence {porExtenso(vencimento)}</Texto>
      </View>
      <Aviso texto={erro} />
      <BotaoGrande label={enviando ? 'Salvando...' : 'Salvar esta conta'} Icone={Check} desabilitado={enviando} onPress={salvar} />
      <BotaoGrande label="Cancelar e voltar" Icone={X} variante="secundario" onPress={aoCancelar} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: espaco.grande },
  grupo: { gap: espaco.pequeno },
});
