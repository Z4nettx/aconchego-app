import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Assistente, type Passo } from '@/components/Assistente';
import { Calendario } from '@/components/Calendario';
import { Campo } from '@/components/Campo';
import { Cartao } from '@/components/Cartao';
import { IconeRedondo } from '@/components/IconeRedondo';
import { Opcoes } from '@/components/Opcoes';
import { Texto } from '@/components/Texto';
import {
  categoriaFalada,
  dataFalada,
  entenderFraseConta,
  simOuNao,
  valorFalado,
} from '@/features/voz/entender';
import { mesDe, porExtenso } from '@/lib/datas';
import { espaco, modulos } from '@/theme/tokens';

import { ICONE_CATEGORIA } from './icones';
import { CATEGORIAS, lerReais, reais, rotuloCategoria, type Categoria } from './organizar';
import type { ValoresFatura } from './useFaturas';

const { cor: COR, fundo: FUNDO } = modulos.contas;

/** 15075 vira "150,75", para o campo de valor. */
const paraCampo = (centavos: number) => reais(centavos).replace(/^R\$\s?/, '');

/** "150 reais e 75 centavos", para ler em voz alta. */
function valorLido(centavos: number): string {
  const r = Math.floor(centavos / 100);
  const c = centavos % 100;
  const parteReais = r ? `${r} ${r === 1 ? 'real' : 'reais'}` : '';
  const parteCentavos = c ? `${c} ${c === 1 ? 'centavo' : 'centavos'}` : '';
  return [parteReais, parteCentavos].filter(Boolean).join(' e ');
}

type Props = {
  hoje: string;
  enviando: boolean;
  erro: string | null;
  aoSalvar: (valores: ValoresFatura) => void;
  aoSair: () => void;
  aoPreferirFormulario: () => void;
};

/** Nova conta, uma pergunta por tela, com voz (RN-78). */
export function AssistenteConta({ hoje, enviando, erro, aoSalvar, aoSair, aoPreferirFormulario }: Props) {
  const [descricao, setDescricao] = useState('');
  const [categoria, setCategoria] = useState<Categoria | null>(null);
  const [valor, setValor] = useState('');
  const [vencimento, setVencimento] = useState<string | null>(null);
  const [mes, setMes] = useState(mesDe(hoje));
  const [recorrente, setRecorrente] = useState(true);

  const centavos = lerReais(valor);
  const tipo = categoria ?? categoriaFalada(descricao) ?? 'outros';

  const escolherData = (iso: string) => {
    setVencimento(iso);
    setMes(mesDe(iso));
  };

  const passos: Passo[] = [
    {
      chave: 'nome',
      pergunta: 'Que conta é essa?',
      ajuda:
        'Toque em "Falar a conta inteira" e diga tudo de uma vez, como: "Conta de luz, 150 reais, vence dia 10, todo mês". Ou escreva só o nome abaixo.',
      rotuloFalar: 'Falar a conta inteira',
      falarEmDestaque: true,
      problema: descricao.trim() ? null : 'Escreva ou fale o nome da conta para continuar.',
      resposta: descricao.trim() || 'Sem nome',
      aoOuvir: (texto) => {
        const r = entenderFraseConta(texto, hoje);
        if (!r.descricao) return 'Não entendi o nome. Fale de novo ou escreva abaixo.';
        setDescricao(r.descricao.slice(0, 80));
        if (r.categoria) setCategoria(r.categoria);
        if (r.centavos) setValor(paraCampo(r.centavos));
        if (r.vencimento) escolherData(r.vencimento);
        if (r.recorrente !== undefined) setRecorrente(r.recorrente);
        // Só o nome: segue pergunta por pergunta. Com mais, pergunta só o que faltou.
        if (!r.centavos && !r.vencimento) return null;
        return {
          perguntar: [
            ...(r.categoria ? [] : ['tipo']),
            ...(r.centavos ? [] : ['valor']),
            ...(r.vencimento ? [] : ['vencimento']),
          ],
        };
      },
      conteudo: (
        <Campo
          rotulo="Nome da conta"
          placeholder="Escreva o nome da conta aqui"
          value={descricao}
          onChangeText={setDescricao}
          maxLength={80}
          returnKeyType="done"
        />
      ),
    },
    {
      chave: 'tipo',
      pergunta: 'De que tipo é a conta?',
      ajuda: 'Toque no desenho que combina com a conta.',
      resposta: rotuloCategoria(tipo),
      aoOuvir: (texto) => {
        const c = categoriaFalada(texto);
        if (c) setCategoria(c);
        return c ? null : 'Não entendi. Diga, por exemplo, "luz", "água" ou "internet", ou toque numa opção.';
      },
      conteudo: (
        <Opcoes
          cor={COR}
          colunas={2}
          opcoes={CATEGORIAS.map((c) => ({ valor: c.valor, rotulo: c.rotulo.split(' (')[0], Icone: ICONE_CATEGORIA[c.valor] }))}
          marcadas={[tipo]}
          aoTocar={setCategoria}
        />
      ),
    },
    {
      chave: 'valor',
      pergunta: 'Qual é o valor da conta?',
      ajuda: 'Está escrito na conta, perto de "Total a pagar".',
      problema: centavos ? null : 'Escreva ou fale o valor, como 150,75.',
      resposta: centavos ? reais(centavos) : 'Sem valor',
      aoOuvir: (texto) => {
        const v = valorFalado(texto);
        if (!v) return 'Não entendi o valor. Diga, por exemplo, "150 reais e 75 centavos".';
        setValor(paraCampo(v));
        return null;
      },
      conteudo: (
        <View style={styles.grupo}>
          <Campo
            rotulo="Valor em reais"
            placeholder="Digite o valor aqui, como 150,75"
            value={valor}
            onChangeText={setValor}
            keyboardType="decimal-pad"
            maxLength={14}
            returnKeyType="done"
          />
          {centavos ? <Texto variante="destaque" style={{ color: COR }}>{reais(centavos)}</Texto> : null}
        </View>
      ),
    },
    {
      chave: 'vencimento',
      pergunta: 'Que dia a conta vence?',
      ajuda: 'Toque no dia no calendário, ou fale, como "dia 10".',
      problema: vencimento ? null : 'Toque no dia em que a conta vence.',
      resposta: vencimento ? porExtenso(vencimento) : 'Sem dia',
      aoOuvir: (texto) => {
        const d = dataFalada(texto, hoje);
        if (!d) return 'Não entendi o dia. Diga, por exemplo, "dia 10" ou "5 de janeiro".';
        escolherData(d);
        return null;
      },
      conteudo: (
        <View style={styles.grupo}>
          <Calendario
            mes={mes}
            aoMudarMes={setMes}
            selecionado={vencimento ?? ''}
            aoEscolher={setVencimento}
            hoje={hoje}
            cor={COR}
          />
          {vencimento ? (
            <Texto variante="destaque" style={{ color: COR }} accessibilityLiveRegion="polite">
              Vence {porExtenso(vencimento)}
            </Texto>
          ) : null}
        </View>
      ),
    },
    {
      chave: 'recorrente',
      pergunta: 'Essa conta vem todo mês?',
      resposta: recorrente ? 'Sim, todo mês' : 'Só esta vez',
      aoOuvir: (texto) => {
        const sim = simOuNao(texto);
        if (sim === null) return 'Não entendi. Diga "sim" ou "não".';
        setRecorrente(sim);
        return null;
      },
      conteudo: (
        <View style={styles.grupo}>
          <Opcoes
            cor={COR}
            colunas={1}
            opcoes={[
              { valor: 'sim', rotulo: 'Sim, vem todo mês' },
              { valor: 'nao', rotulo: 'Não, é só esta vez' },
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
      ),
    },
  ];

  const resumoFalado = [
    descricao.trim(),
    centavos ? valorLido(centavos) : '',
    vencimento ? `vence ${porExtenso(vencimento)}` : '',
    recorrente ? 'todo mês' : 'só esta vez',
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <Assistente
      titulo="Nova conta"
      passos={passos}
      resumoFalado={resumoFalado}
      rotuloSalvar="Está certo, salvar a conta"
      enviando={enviando}
      erro={erro}
      aoSair={aoSair}
      alternativa={{ rotulo: 'Prefiro preencher tudo numa tela só', aoTocar: aoPreferirFormulario }}
      aoSalvar={() => {
        if (!centavos || !vencimento) return;
        aoSalvar({ descricao: descricao.trim(), categoria: tipo, centavos, vencimento, recorrente });
      }}
      resumo={
        <Cartao corDestaque={COR}>
          <View style={styles.linha}>
            <IconeRedondo Icone={ICONE_CATEGORIA[tipo]} cor={COR} fundo={FUNDO} tamanho={56} />
            <View style={styles.flex}>
              <Texto variante="titulo">{descricao.trim()}</Texto>
              <Texto variante="destaque">{centavos ? reais(centavos) : ''}</Texto>
            </View>
          </View>
          <Texto>
            <Texto style={styles.negrito}>Vence: </Texto>
            {vencimento ? porExtenso(vencimento) : ''}
          </Texto>
          <Texto>
            <Texto style={styles.negrito}>Tipo: </Texto>
            {rotuloCategoria(tipo)}
          </Texto>
          <Texto>
            <Texto style={styles.negrito}>Todo mês: </Texto>
            {recorrente ? 'Sim' : 'Não, só esta vez'}
          </Texto>
        </Cartao>
      }
    />
  );
}

const styles = StyleSheet.create({
  grupo: { gap: espaco.medio },
  linha: { flexDirection: 'row', alignItems: 'center', gap: espaco.medio },
  flex: { flex: 1, gap: 2 },
  negrito: { fontWeight: '700' },
});
