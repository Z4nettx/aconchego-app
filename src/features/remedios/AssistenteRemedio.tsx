import { Clock, Droplets, Package, Pill } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Assistente, type Passo } from '@/components/Assistente';
import { BotaoGrande } from '@/components/BotaoGrande';
import { Campo } from '@/components/Campo';
import { CampoHorario } from '@/components/CampoHorario';
import { Cartao } from '@/components/Cartao';
import { Contador } from '@/components/Contador';
import { IconeAdicionar } from '@/components/IconeAdicionar';
import { IconeRedondo } from '@/components/IconeRedondo';
import { Opcoes } from '@/components/Opcoes';
import { Texto } from '@/components/Texto';
import {
  diasDaSemanaFalados,
  duracaoFalada,
  entenderFraseRemedio,
  horariosFalados,
  numeroFalado,
  PERIODOS,
  simOuNao,
  tipoFalado,
} from '@/features/voz/entender';
import { completa, DIAS_CURTOS, NOMES_DIA, somarDias } from '@/lib/datas';
import { cores, espaco, modulos } from '@/theme/tokens';

import { formatarMassa, horaFalada, juntar, ROTULO_TIPO, textoDose, textoDosDias, type TipoRemedio } from './agenda';
import type { ValoresRemedio } from './FormRemedio';

const { cor: COR, fundo: FUNDO } = modulos.remedios;
const TODOS = [1, 2, 3, 4, 5, 6, 7];
const ICONE_TIPO = { comprimido: Pill, gotas: Droplets, po: Package } as const;
const UNIDADE: Record<TipoRemedio, [string, string]> = {
  comprimido: ['comprimido', 'comprimidos'],
  gotas: ['gota', 'gotas'],
  po: ['medida', 'medidas'],
};
const PERGUNTA_QTD: Record<TipoRemedio, string> = {
  comprimido: 'Quantos comprimidos de cada vez?',
  gotas: 'Quantas gotas de cada vez?',
  po: 'Quantas medidas de cada vez?',
};
const ATALHOS_QTD: Record<TipoRemedio, number[]> = {
  comprimido: [0.5, 1, 2],
  gotas: [5, 10, 20, 30],
  po: [0.5, 1, 2],
};
const CUIDADOS = ['Em jejum', 'Antes de comer', 'Depois de comer', 'Com bastante água'];
const NAO_ENTENDI = 'Não entendi. Tente de novo ou toque numa das opções.';

/** 0,5 vira "meio"; 1,5, "1 e meio". */
function quantidadeEscrita(n: number, tipo: TipoRemedio): string {
  const [um, varios] = UNIDADE[tipo];
  if (n === 0.5) return `meio ${um}`;
  const inteiro = Math.floor(n);
  const texto = n % 1 === 0.5 ? `${inteiro} e meio` : String(n).replace('.', ',');
  return `${texto} ${n > 1 ? varios : um}`;
}

const horaCurtaLida = (h: string) => h.replace(/^0/, '').replace(':00', 'h');

type Props = {
  hoje: string;
  enviando: boolean;
  erro: string | null;
  aoSalvar: (valores: ValoresRemedio) => void;
  aoSair: () => void;
  aoPreferirFormulario: () => void;
};

/** Novo remédio, uma pergunta por tela, com voz (RN-78). */
export function AssistenteRemedio({ hoje, enviando, erro, aoSalvar, aoSair, aoPreferirFormulario }: Props) {
  const [nome, setNome] = useState('');
  const [tipo, setTipo] = useState<TipoRemedio>('comprimido');
  const [quantidade, setQuantidade] = useState(1);
  const [massa, setMassa] = useState('');
  const [horarios, setHorarios] = useState<string[]>([]);
  const [todosOsDias, setTodosOsDias] = useState(true);
  const [dias, setDias] = useState<number[]>(TODOS);
  const [continuo, setContinuo] = useState(true);
  const [quantosDias, setQuantosDias] = useState(7);
  const [cuidado, setCuidado] = useState('');

  const mg = tipo === 'comprimido' && /^\d{1,6}$/.test(massa.trim()) ? Number(massa.trim()) : null;
  const fim = continuo ? null : somarDias(hoje, quantosDias - 1);
  const diasFinais = todosOsDias ? TODOS : [...dias].sort();
  const ordenados = [...horarios].sort();
  const dose = textoDose({ tipo, quantidade, massa_mg: mg, dosagem: null });

  const mudarTipo = (novo: TipoRemedio) => {
    setTipo(novo);
    if (novo === 'gotas' && !Number.isInteger(quantidade)) setQuantidade(Math.max(1, Math.round(quantidade)));
  };

  const passoNome: Passo = {
    chave: 'nome',
    pergunta: 'Qual é o remédio?',
    ajuda:
      'Toque em "Falar o remédio inteiro" e diga tudo de uma vez, como: "Losartana, um comprimido às 8 e às 20, todos os dias". Ou escreva só o nome abaixo.',
    rotuloFalar: 'Falar o remédio inteiro',
    falarEmDestaque: true,
    problema: nome.trim() ? null : 'Escreva ou fale o nome do remédio para continuar.',
    resposta: nome.trim() || 'Sem nome',
    aoOuvir: (texto) => {
      const r = entenderFraseRemedio(texto);
      if (!r.nome) return 'Não entendi o nome. Fale de novo ou escreva abaixo.';
      setNome(r.nome.slice(0, 80));
      if (r.tipo) mudarTipo(r.tipo);
      if (r.quantidade) setQuantidade(r.tipo === 'gotas' ? Math.max(1, Math.round(r.quantidade)) : r.quantidade);
      if (r.massa_mg) setMassa(String(Math.round(r.massa_mg)));
      if (r.horarios) setHorarios(r.horarios);
      if (r.dias) {
        setTodosOsDias(r.dias.length === 7);
        setDias(r.dias);
      }
      if (r.duracao && 'continuo' in r.duracao) setContinuo(true);
      else if (r.duracao && r.duracao.dias >= 1 && r.duracao.dias <= 365) {
        setContinuo(false);
        setQuantosDias(r.duracao.dias);
      }
      if (r.cuidado) setCuidado(r.cuidado);
      // Só o nome: segue pergunta por pergunta. Com mais, pergunta só o que faltou.
      if (!r.quantidade && !r.horarios) return null;
      const faltam = [
        ...(r.tipo ? [] : ['tipo']),
        ...(r.quantidade ? [] : ['quantidade']),
        ...(r.horarios ? [] : ['horarios']),
      ];
      return { perguntar: faltam };
    },
    conteudo: (
      <Campo
        rotulo="Nome do remédio"
        placeholder="Escreva o nome do remédio aqui"
        value={nome}
        onChangeText={setNome}
        maxLength={80}
        returnKeyType="done"
      />
    ),
  };

  const passoTipo: Passo = {
    chave: 'tipo',
    pergunta: 'Como é o remédio?',
    ajuda: 'Toque no desenho que parece com o seu remédio.',
    resposta: ROTULO_TIPO[tipo],
    aoOuvir: (texto) => {
      const t = tipoFalado(texto);
      if (t) mudarTipo(t);
      return t ? null : 'Não entendi. Diga "comprimido", "gotas" ou "pó", ou toque numa opção.';
    },
    conteudo: (
      <Opcoes
        cor={COR}
        colunas={1}
        opcoes={(['comprimido', 'gotas', 'po'] as const).map((t) => ({
          valor: t,
          rotulo: t === 'comprimido' ? 'Comprimido ou cápsula' : t === 'gotas' ? 'Gotas' : 'Pó ou sachê',
          Icone: ICONE_TIPO[t],
        }))}
        marcadas={[tipo]}
        aoTocar={mudarTipo}
      />
    ),
  };

  const passoQuantidade: Passo = {
    chave: 'quantidade',
    pergunta: PERGUNTA_QTD[tipo],
    ajuda: 'Toque no menos ou no mais até ficar certo.',
    resposta: quantidadeEscrita(quantidade, tipo),
    aoOuvir: (texto) => {
      const n = numeroFalado(texto);
      if (!n || n > 999 || (tipo === 'gotas' && !Number.isInteger(n))) return NAO_ENTENDI;
      setQuantidade(n);
      return null;
    },
    conteudo: (
      <View style={styles.grupo}>
        <Contador
          rotulo="Quantidade de cada vez"
          valor={quantidade}
          aoMudar={setQuantidade}
          passo={tipo === 'gotas' ? 1 : 0.5}
          formatar={(n) => quantidadeEscrita(n, tipo)}
        />
        <Opcoes
          cor={COR}
          opcoes={ATALHOS_QTD[tipo].map((n) => ({ valor: n, rotulo: quantidadeEscrita(n, tipo) }))}
          marcadas={[quantidade]}
          aoTocar={setQuantidade}
        />
      </View>
    ),
  };

  const passoMassa: Passo = {
    chave: 'massa',
    pergunta: 'Quantos mg tem cada comprimido?',
    ajuda: 'Está escrito na caixa, como "50 mg". Se não souber, deixe em branco e toque em Próximo.',
    problema: massa.trim() && !mg ? 'Escreva só o número, como 50.' : null,
    resposta: mg ? formatarMassa(mg) : 'Não sei',
    aoOuvir: (texto) => {
      const n = numeroFalado(texto);
      if (!n || !Number.isInteger(n)) return NAO_ENTENDI;
      setMassa(String(n));
      return null;
    },
    conteudo: (
      <Campo
        rotulo="Miligramas (mg)"
        placeholder="Digite os mg aqui, como 50"
        value={massa}
        onChangeText={setMassa}
        keyboardType="number-pad"
        maxLength={6}
      />
    ),
  };

  const presets = PERIODOS.map((p) => p.hora as string);
  const outros = ordenados.filter((h) => !presets.includes(h));
  const passoHorarios: Passo = {
    chave: 'horarios',
    pergunta: 'Em que horas você toma?',
    ajuda: 'Pode marcar mais de um. Para outra hora, toque em "Escolher outro horário".',
    problema: horarios.length ? null : 'Marque pelo menos um horário.',
    resposta: juntar(ordenados.map(horaCurtaLida)) || 'Nenhum',
    aoOuvir: (texto) => {
      const achados = horariosFalados(texto);
      if (!achados.length) return 'Não entendi a hora. Diga, por exemplo, "às 8 e às 20" ou "de manhã".';
      setHorarios(achados);
      return null;
    },
    conteudo: (
      <View style={styles.grupo}>
        <Opcoes
          multipla
          cor={COR}
          colunas={1}
          opcoes={PERIODOS.map((p) => ({ valor: p.hora as string, rotulo: `${p.rotulo} (${horaCurtaLida(p.hora)})` }))}
          marcadas={horarios}
          aoTocar={(h) => setHorarios(horarios.includes(h) ? horarios.filter((x) => x !== h) : [...horarios, h])}
        />
        {outros.length ? (
          <View style={styles.horarios}>
            {outros.map((h) => (
              <CampoHorario
                key={h}
                rotulo="Outro horário"
                valor={h}
                cor={COR}
                aoMudar={(novo) => setHorarios([...new Set(horarios.map((x) => (x === h ? novo : x)))])}
                aoTirar={() => setHorarios(horarios.filter((x) => x !== h))}
              />
            ))}
          </View>
        ) : null}
        {horarios.length < 8 ? (
          <BotaoGrande
            label="Escolher outro horário"
            variante="secundario"
            icone={<IconeAdicionar Icone={Clock} cor={COR} fundo={cores.superficie} />}
            onPress={() => {
              const livre = ['07:00', '09:00', '10:00', '14:00', '18:00', '21:00'].find((h) => !horarios.includes(h));
              if (livre) setHorarios([...horarios, livre]);
            }}
          />
        ) : null}
        {outros.length ? (
          <Texto variante="pequeno" suave>
            Toque no horário acima para mudar a hora.
          </Texto>
        ) : null}
      </View>
    ),
  };

  const passoDias: Passo = {
    chave: 'dias',
    pergunta: 'Você toma todos os dias?',
    problema: diasFinais.length ? null : 'Marque pelo menos um dia.',
    resposta: textoDosDias(diasFinais),
    aoOuvir: (texto) => {
      const nomes = diasDaSemanaFalados(texto);
      if (nomes.length) {
        setTodosOsDias(nomes.length === 7);
        setDias(nomes);
        return null;
      }
      const sim = simOuNao(texto);
      if (sim === null) return 'Não entendi. Diga "sim", ou os dias, como "segunda e quarta".';
      setTodosOsDias(sim);
      return sim ? null : 'Agora toque nos dias em que você toma.';
    },
    conteudo: (
      <View style={styles.grupo}>
        <Opcoes
          cor={COR}
          colunas={1}
          opcoes={[
            { valor: 'todos', rotulo: 'Sim, todos os dias' },
            { valor: 'alguns', rotulo: 'Não, só em alguns dias' },
          ]}
          marcadas={[todosOsDias ? 'todos' : 'alguns']}
          aoTocar={(v) => setTodosOsDias(v === 'todos')}
        />
        {todosOsDias ? null : (
          <>
            <Texto variante="destaque">Em quais dias?</Texto>
            <Opcoes
              multipla
              cor={COR}
              colunas={2}
              opcoes={NOMES_DIA.map((d, i) => ({ valor: i + 1, rotulo: d.charAt(0).toUpperCase() + d.slice(1) }))}
              marcadas={dias}
              aoTocar={(d) => setDias(dias.includes(d) ? dias.filter((x) => x !== d) : [...dias, d])}
            />
          </>
        )}
      </View>
    ),
  };

  const passoFim: Passo = {
    chave: 'fim',
    pergunta: 'Até quando você vai tomar?',
    resposta: fim ? `Por ${quantosDias} dias, até ${completa(fim)}` : 'Sempre, sem data para parar',
    aoOuvir: (texto) => {
      const d = duracaoFalada(texto);
      if (!d) return 'Não entendi. Diga "sempre", ou por quanto tempo, como "7 dias".';
      if ('continuo' in d) setContinuo(true);
      else if (d.dias >= 1 && d.dias <= 365) {
        setContinuo(false);
        setQuantosDias(d.dias);
      } else return 'Diga um tempo de 1 a 365 dias.';
      return null;
    },
    conteudo: (
      <View style={styles.grupo}>
        <Opcoes
          cor={COR}
          colunas={1}
          opcoes={[
            { valor: 'continuo', rotulo: 'Sempre, sem data para parar' },
            { valor: 'dias', rotulo: 'Por alguns dias' },
          ]}
          marcadas={[continuo ? 'continuo' : 'dias']}
          aoTocar={(v) => setContinuo(v === 'continuo')}
        />
        {continuo ? null : (
          <>
            <Texto variante="destaque">Por quantos dias?</Texto>
            <Contador
              rotulo="Quantos dias"
              valor={quantosDias}
              aoMudar={setQuantosDias}
              minimo={1}
              maximo={365}
              formatar={(n) => `${n} ${n === 1 ? 'dia' : 'dias'}`}
            />
            <Opcoes
              cor={COR}
              opcoes={[7, 10, 14, 30].map((n) => ({ valor: n, rotulo: `${n} dias` }))}
              marcadas={[quantosDias]}
              aoTocar={setQuantosDias}
            />
            {fim ? <Texto style={{ color: COR, fontWeight: '700' }}>Último dia: {completa(fim)}</Texto> : null}
          </>
        )}
      </View>
    ),
  };

  const passoCuidado: Passo = {
    chave: 'cuidado',
    pergunta: 'Precisa de algum cuidado ao tomar?',
    ajuda: 'Se não precisar, é só tocar em Próximo.',
    resposta: cuidado.trim() || 'Nenhum',
    aoOuvir: (texto) => {
      setCuidado(simOuNao(texto) === false || /nenhum/i.test(texto) ? '' : texto.slice(0, 200));
      return null;
    },
    conteudo: (
      <View style={styles.grupo}>
        <Opcoes
          cor={COR}
          colunas={2}
          opcoes={[{ valor: '', rotulo: 'Nenhum' }, ...CUIDADOS.map((c) => ({ valor: c, rotulo: c }))]}
          marcadas={[CUIDADOS.includes(cuidado) || !cuidado ? cuidado : '__outro']}
          aoTocar={setCuidado}
        />
        <Campo
          rotulo="Outro cuidado"
          placeholder="Escreva aqui, se for outro"
          value={CUIDADOS.includes(cuidado) ? '' : cuidado}
          onChangeText={setCuidado}
          maxLength={200}
          returnKeyType="done"
        />
      </View>
    ),
  };

  const passos = [
    passoNome,
    passoTipo,
    passoQuantidade,
    ...(tipo === 'comprimido' ? [passoMassa] : []),
    passoHorarios,
    passoDias,
    passoFim,
    passoCuidado,
  ];

  const resumoFalado = [
    nome.trim(),
    `${quantidadeEscrita(quantidade, tipo)}${mg ? ` de ${formatarMassa(mg).replace('mg', 'miligramas')}` : ''}`,
    `às ${juntar(ordenados.map(horaFalada))}`,
    todosOsDias ? 'todos os dias' : juntar(diasFinais.map((d) => NOMES_DIA[d - 1])),
    fim ? `por ${quantosDias} dias` : 'sem data para parar',
    cuidado.trim(),
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <Assistente
      titulo="Novo remédio"
      passos={passos}
      resumoFalado={resumoFalado}
      rotuloSalvar="Está certo, salvar o remédio"
      enviando={enviando}
      erro={erro}
      aoSair={aoSair}
      alternativa={{ rotulo: 'Prefiro preencher tudo numa tela só', aoTocar: aoPreferirFormulario }}
      aoSalvar={() =>
        aoSalvar({
          nome: nome.trim(),
          tipo,
          quantidade,
          massa_mg: mg,
          instrucoes: cuidado.trim() || null,
          horarios: ordenados,
          dias_semana: diasFinais,
          fim,
        })
      }
      resumo={
        <Cartao corDestaque={COR}>
          <View style={styles.linha}>
            <IconeRedondo Icone={ICONE_TIPO[tipo]} cor={COR} fundo={FUNDO} tamanho={56} />
            <View style={styles.flex}>
              <Texto variante="titulo">{nome.trim()}</Texto>
              <Texto variante="destaque">{dose}</Texto>
            </View>
          </View>
          <Texto>
            <Texto style={styles.negrito}>Horários: </Texto>
            {juntar(ordenados.map(horaCurtaLida))}
          </Texto>
          <Texto>
            <Texto style={styles.negrito}>Dias: </Texto>
            {todosOsDias ? 'Todos os dias' : juntar(diasFinais.map((d) => DIAS_CURTOS[d - 1]))}
          </Texto>
          <Texto>
            <Texto style={styles.negrito}>Até quando: </Texto>
            {fim ? `${completa(fim)} (${quantosDias} dias)` : 'Sempre, sem data para parar'}
          </Texto>
          {cuidado.trim() ? (
            <Texto>
              <Texto style={styles.negrito}>Cuidado: </Texto>
              {cuidado.trim()}
            </Texto>
          ) : null}
        </Cartao>
      }
    />
  );
}

const styles = StyleSheet.create({
  grupo: { gap: espaco.medio },
  horarios: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.pequeno },
  linha: { flexDirection: 'row', alignItems: 'center', gap: espaco.medio },
  flex: { flex: 1, gap: 2 },
  negrito: { fontWeight: '700' },
});
