import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { Aviso } from '@/components/Aviso';
import { BotaoGrande } from '@/components/BotaoGrande';
import { Cartao } from '@/components/Cartao';
import { ConfirmarAcao } from '@/components/ConfirmarAcao';
import { Selo } from '@/components/Selo';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { AVISO_GOLPE } from '@/content/comoPagar';
import { FormFatura } from '@/features/contas/FormFatura';
import {
  centavos,
  reais,
  rotuloCategoria,
  situacao,
  textoVencimento,
  type Fatura,
} from '@/features/contas/organizar';
import { alterarFatura, buscarFatura, excluirFatura, marcarPaga } from '@/features/contas/useFaturas';
import { completa, hojeIso } from '@/lib/datas';
import { cores } from '@/theme/tokens';

type Confirmacao = 'pagar' | 'excluir' | null;

export default function DetalheConta() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [fatura, setFatura] = useState<Fatura | null | undefined>(undefined);
  const [erro, setErro] = useState<string | null>(null);
  const [editando, setEditando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [confirmar, setConfirmar] = useState<Confirmacao>(null);
  const [copiado, setCopiado] = useState(false);
  const hoje = hojeIso();

  const carregar = useCallback(async () => {
    const { fatura: f, erro: falha } = await buscarFatura(id);
    setFatura(f);
    setErro(falha);
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void carregar();
  }, [carregar]);

  if (fatura === undefined) return <Tela titulo="Conta">{<Texto suave>Carregando...</Texto>}</Tela>;
  if (fatura === null) {
    return (
      <Tela titulo="Conta">
        <Aviso texto={erro ?? 'Não encontramos esta conta.'} />
        <BotaoGrande label="Voltar" onPress={() => router.back()} />
      </Tela>
    );
  }

  if (editando) {
    return (
      <Tela>
        <FormFatura
          hoje={hoje}
          inicial={fatura}
          enviando={enviando}
          erro={erro}
          aoCancelar={() => setEditando(false)}
          aoSalvar={async (valores) => {
            setEnviando(true);
            const { erro: falha } = await alterarFatura(fatura.id, valores);
            setEnviando(false);
            if (falha) return setErro(falha);
            setEditando(false);
            await carregar();
          }}
        />
      </Tela>
    );
  }

  const s = situacao(fatura, hoje);

  const executar = async () => {
    const acao = confirmar;
    setConfirmar(null);
    const { erro: falha } =
      acao === 'pagar' ? await marcarPaga(fatura.id) : await excluirFatura(fatura.id);
    if (falha) return setErro(falha);
    router.back();
  };

  return (
    <Tela titulo={fatura.descricao}>
      <Cartao destaque={s !== 'paga'}>
        <Texto variante="titulo">{reais(centavos(fatura.valor))}</Texto>
        <Texto
          variante="destaque"
          style={s === 'vencida' ? { color: cores.perigo } : undefined}
        >
          {textoVencimento(fatura, hoje)}
        </Texto>
        <Texto>Vencimento: {completa(fatura.vencimento)}</Texto>
        <Texto>Tipo: {rotuloCategoria(fatura.categoria)}</Texto>
        <Texto>{fatura.recorrente ? 'Vem todo mês' : 'Só esta vez'}</Texto>
        {s === 'paga' ? <Selo texto="Paga" tom="sucesso" /> : null}
      </Cartao>

      {fatura.codigo_pagamento ? (
        <Cartao>
          <Texto variante="destaque">Código para pagar</Texto>
          <Texto selectable>{fatura.codigo_pagamento}</Texto>
          {/* RN-27: copiar com um toque, com confirmação. */}
          <BotaoGrande
            label={copiado ? 'Código copiado' : 'Copiar código'}
            onPress={async () => {
              await Clipboard.setStringAsync(fatura.codigo_pagamento ?? '');
              setCopiado(true);
            }}
          />
          {copiado ? (
            <Texto accessibilityLiveRegion="polite">
              Agora abra o aplicativo do seu banco e cole o código.
            </Texto>
          ) : null}
        </Cartao>
      ) : null}

      <Aviso texto={erro} />
      {s !== 'paga' ? <BotaoGrande label="Marcar como paga" onPress={() => setConfirmar('pagar')} /> : null}
      <BotaoGrande label="Alterar esta conta" variante="secundario" onPress={() => setEditando(true)} />
      <BotaoGrande label="Voltar" variante="secundario" onPress={() => router.back()} />
      <BotaoGrande label="Excluir esta conta" variante="perigo" onPress={() => setConfirmar('excluir')} />

      <Texto suave>{AVISO_GOLPE}</Texto>

      <ConfirmarAcao
        visivel={confirmar !== null}
        titulo={confirmar === 'pagar' ? 'Você já pagou esta conta?' : 'Excluir esta conta?'}
        mensagem={
          confirmar === 'pagar'
            ? fatura.recorrente
              ? 'A do mês que vem já vai aparecer na lista.'
              : undefined
            : 'Isso não pode ser desfeito.'
        }
        rotuloConfirmar={confirmar === 'pagar' ? 'Sim, já paguei' : 'Sim, excluir'}
        perigosa={confirmar === 'excluir'}
        onConfirmar={() => void executar()}
        onCancelar={() => setConfirmar(null)}
      />
    </Tela>
  );
}
