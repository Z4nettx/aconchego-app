import { ArrowLeft, ArrowRight, Check, Pencil, Volume2 } from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/Aviso';
import { BotaoFalar } from '@/components/BotaoFalar';
import { BotaoGrande } from '@/components/BotaoGrande';
import { CartaoToque } from '@/components/CartaoToque';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { simOuNao } from '@/features/voz/entender';
import { falar, pararDeFalar } from '@/features/voz/useOuvir';
import { useCorDoModulo } from '@/theme/CorDoModulo';
import { ALVO_MINIMO, cores, espaco, raio } from '@/theme/tokens';

export type Passo = {
  chave: string;
  /** A pergunta, em letra grande. */
  pergunta: string;
  /** Uma frase de ajuda abaixo da pergunta. */
  ajuda?: string;
  conteudo: ReactNode;
  /** Por que ainda não dá para seguir; null ou vazio quando a resposta serve. */
  problema?: string | null;
  /** A resposta dada, em poucas palavras, para a lista do resumo. */
  resposta: string;
  /**
   * Entende a resposta falada e preenche a tela. Devolve null se entendeu, a frase de
   * "não entendi", ou `{ perguntar }`: as únicas perguntas que ainda faltam (vazio vai
   * direto ao resumo). Sem ele, a pergunta não tem botão de falar.
   */
  aoOuvir?: (texto: string) => string | null | { perguntar: string[] };
  /** Texto do botão de falar (padrão: "Falar a resposta"). */
  rotuloFalar?: string;
  /** Botão de falar cheio, no topo: a voz é o jeito principal de responder. */
  falarEmDestaque?: boolean;
};

type Props = {
  titulo: string;
  passos: Passo[];
  /** Conteúdo do resumo final e o texto que o app lê em voz alta. */
  resumo: ReactNode;
  resumoFalado: string;
  rotuloSalvar: string;
  enviando: boolean;
  erro: string | null;
  aoSalvar: () => void;
  aoSair: () => void;
  /** Botão discreto no fim de cada pergunta, ex.: "Preencher tudo numa tela só". */
  alternativa?: { rotulo: string; aoTocar: () => void };
};

/**
 * Passo a passo com uma pergunta por tela (RN-78): botões grandes ou voz para responder,
 * "Próximo" para seguir e, no fim, um resumo lido em voz alta para conferir antes de salvar.
 */
export function Assistente({
  titulo,
  passos,
  resumo,
  resumoFalado,
  rotuloSalvar,
  enviando,
  erro,
  aoSalvar,
  aoSair,
  alternativa,
}: Props) {
  const { cor } = useCorDoModulo();
  // Perguntas a fazer, em ordem. Depois de uma frase falada, fica só o que faltou.
  const [fila, setFila] = useState<string[] | null>(null);
  const [atual, setAtual] = useState<string>(passos[0]?.chave ?? 'resumo');
  // Veio do resumo para mudar uma resposta: o "Próximo" volta direto para o resumo.
  const [revisando, setRevisando] = useState(false);
  const [tentou, setTentou] = useState(false);
  const [ouvido, setOuvido] = useState<string | null>(null);
  const [naoEntendi, setNaoEntendi] = useState<string | null>(null);

  const ordem = (fila ?? passos.map((p) => p.chave)).filter((c) => passos.some((p) => p.chave === c));
  const passo = passos.find((p) => p.chave === atual) ?? null;
  const noResumo = !passo;
  const indice = Math.max(0, ordem.indexOf(atual));

  const ir = (chave: string) => {
    pararDeFalar();
    setAtual(chave);
    setTentou(false);
    setOuvido(null);
    setNaoEntendi(null);
  };

  useEffect(() => {
    if (noResumo) falar(`Confira. ${resumoFalado}. Está certo?`);
    // Lê só ao chegar no resumo, não a cada letra mudada.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [noResumo]);

  useEffect(() => pararDeFalar, []);

  const avancar = () => {
    if (passo?.problema) {
      setTentou(true);
      return;
    }
    if (revisando) {
      setRevisando(false);
      ir('resumo');
    } else ir(ordem[indice + 1] ?? 'resumo');
  };

  if (!passo) {
    return (
      <Tela titulo={titulo} aoVoltar={aoSair} chaveRolagem="resumo">
        <Texto variante="titulo" accessibilityRole="header">
          Confira antes de salvar
        </Texto>
        {resumo}
        <Aviso texto={erro} />
        <BotaoGrande Icone={Check} label={enviando ? 'Salvando...' : rotuloSalvar} desabilitado={enviando} onPress={aoSalvar} />
        <BotaoGrande
          Icone={Volume2}
          variante="secundario"
          label="Ouvir o resumo de novo"
          onPress={() => falar(resumoFalado)}
        />
        <BotaoFalar
          rotulo="Responder falando (sim ou não)"
          ouvido={ouvido}
          naoEntendi={naoEntendi}
          aoOuvir={(texto) => {
            setOuvido(texto);
            const resposta = simOuNao(texto);
            if (resposta === true) {
              setNaoEntendi(null);
              aoSalvar();
            } else if (resposta === false) {
              setNaoEntendi('Tudo bem. Toque abaixo no que quer mudar.');
            } else setNaoEntendi('Não entendi. Diga "sim" para salvar ou "não" para mudar.');
          }}
        />

        <Texto variante="destaque" accessibilityRole="header" style={styles.mudar}>
          Algo errado? Toque para mudar:
        </Texto>
        {passos.map((p) => (
          <CartaoToque
            key={p.chave}
            rotulo={`${p.pergunta} Resposta: ${p.resposta}. Toque para mudar.`}
            onPress={() => {
              setRevisando(true);
              ir(p.chave);
            }}
          >
            <View style={styles.linha}>
              <View style={styles.flex}>
                <Texto variante="pequeno" suave>
                  {p.pergunta}
                </Texto>
                <Texto style={{ fontWeight: '700' }}>{p.resposta}</Texto>
              </View>
              <Pencil size={22} color={cor} />
            </View>
          </CartaoToque>
        ))}
      </Tela>
    );
  }

  const total = ordem.length;
  const ultimo = indice === total - 1;

  return (
    <Tela titulo={titulo} aoVoltar={aoSair} chaveRolagem={passo.chave}>
      {revisando || !ordem.includes(atual) ? null : (
      <View style={styles.progresso} accessible accessibilityLabel={`Pergunta ${indice + 1} de ${total}`}>
        <Texto variante="pequeno" style={{ color: cor, fontWeight: '700' }}>
          Pergunta {indice + 1} de {total}
        </Texto>
        <View style={styles.trilho}>
          <View style={[styles.barra, { backgroundColor: cor, width: `${((indice + 1) / total) * 100}%` }]} />
        </View>
      </View>
      )}

      <Texto variante="titulo" accessibilityRole="header">
        {passo.pergunta}
      </Texto>
      {passo.ajuda ? <Texto suave>{passo.ajuda}</Texto> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Ouvir a pergunta"
        onPress={() => falar(`${passo.pergunta} ${passo.ajuda ?? ''}`)}
        style={({ pressed }) => [styles.ouvir, { borderColor: cor }, pressed && { opacity: 0.8 }]}
      >
        <Volume2 size={22} color={cor} />
        <Texto variante="pequeno" style={{ color: cor, fontWeight: '700' }}>
          Ouvir a pergunta
        </Texto>
      </Pressable>

      {passo.aoOuvir ? (
        <BotaoFalar
          rotulo={passo.rotuloFalar}
          destaque={passo.falarEmDestaque}
          ouvido={ouvido}
          naoEntendi={naoEntendi}
          aoOuvir={(texto) => {
            setOuvido(texto);
            const r = passo.aoOuvir?.(texto) ?? null;
            if (r && typeof r === 'object') {
              setFila(r.perguntar);
              ir(r.perguntar[0] ?? 'resumo');
            } else setNaoEntendi(r);
          }}
        />
      ) : null}

      {passo.conteudo}

      <Aviso texto={tentou ? (passo.problema ?? null) : null} />
      <BotaoGrande
        Icone={revisando ? Check : ArrowRight}
        label={revisando ? 'Pronto, voltar ao resumo' : ultimo ? 'Próximo: conferir tudo' : 'Próximo'}
        onPress={avancar}
      />
      {indice > 0 && !revisando ? (
        <BotaoGrande Icone={ArrowLeft} variante="secundario" label="Pergunta anterior" onPress={() => ir(ordem[indice - 1])} />
      ) : null}
      {alternativa && !revisando ? (
        <Pressable
          accessibilityRole="button"
          onPress={alternativa.aoTocar}
          style={({ pressed }) => [styles.alternativa, pressed && { opacity: 0.7 }]}
        >
          <Texto variante="pequeno" style={{ color: cor, fontWeight: '700', textDecorationLine: 'underline' }}>
            {alternativa.rotulo}
          </Texto>
        </Pressable>
      ) : null}
    </Tela>
  );
}

const styles = StyleSheet.create({
  progresso: { gap: espaco.minimo },
  trilho: { height: 10, borderRadius: 5, backgroundColor: cores.superficieSuave, overflow: 'hidden' },
  barra: { height: 10, borderRadius: 5 },
  ouvir: {
    alignSelf: 'flex-start',
    minHeight: ALVO_MINIMO - 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.pequeno,
    paddingHorizontal: espaco.medio,
    borderRadius: raio,
    borderWidth: 1.5,
  },
  mudar: { marginTop: espaco.medio },
  linha: { flexDirection: 'row', alignItems: 'center', gap: espaco.medio },
  flex: { flex: 1, gap: 2 },
  alternativa: { minHeight: ALVO_MINIMO, alignItems: 'center', justifyContent: 'center' },
});
