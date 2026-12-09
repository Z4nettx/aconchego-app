import { useState } from 'react';

import { Calendario } from '@/components/Calendario';
import { Campo } from '@/components/Campo';
import { Cartao } from '@/components/Cartao';
import { Opcoes } from '@/components/Opcoes';
import { Passos } from '@/components/Passos';
import { Texto } from '@/components/Texto';
import { completa, mesDe, porExtenso } from '@/lib/datas';

import { CATEGORIAS, centavos, lerReais, reais, rotuloCategoria, type Categoria, type Fatura } from './organizar';
import type { ValoresFatura } from './useFaturas';

type Props = {
  hoje: string;
  inicial?: Fatura;
  enviando: boolean;
  erro: string | null;
  aoSalvar: (valores: ValoresFatura) => void;
  aoCancelar: () => void;
};

/** Conta a pagar, um campo por passo (RN-21, RN-22, RN-73). */
export function FormFatura({ hoje, inicial, enviando, erro, aoSalvar, aoCancelar }: Props) {
  const [descricao, setDescricao] = useState(inicial?.descricao ?? '');
  const [categoria, setCategoria] = useState<Categoria>(inicial?.categoria ?? 'luz');
  const [valor, setValor] = useState(
    inicial ? reais(centavos(inicial.valor)).replace('R$ ', '') : '',
  );
  const [vencimento, setVencimento] = useState(inicial?.vencimento ?? hoje);
  const [mes, setMes] = useState(mesDe(inicial?.vencimento ?? hoje));
  const [recorrente, setRecorrente] = useState(inicial?.recorrente ?? true);
  const [codigo, setCodigo] = useState(inicial?.codigo_pagamento ?? '');
  const emCentavos = lerReais(valor);

  const passos = [
    {
      titulo: 'Que conta é essa?',
      ajuda: 'Por exemplo: Conta de luz, ou Cartão do banco.',
      conteudo: <Campo rotulo="Nome da conta" value={descricao} onChangeText={setDescricao} maxLength={80} autoFocus />,
      validar: () => (descricao.trim() ? null : 'Escreva o nome da conta.'),
    },
    {
      titulo: 'De que tipo?',
      conteudo: <Opcoes opcoes={CATEGORIAS} marcadas={[categoria]} aoTocar={setCategoria} />,
    },
    {
      titulo: 'Qual o valor?',
      ajuda: 'Em reais. Por exemplo: 150,75.',
      conteudo: (
        <>
          <Campo rotulo="Valor em reais" value={valor} onChangeText={setValor} keyboardType="decimal-pad" maxLength={14} />
          {emCentavos ? <Texto variante="destaque">{reais(emCentavos)}</Texto> : null}
        </>
      ),
      validar: () => (emCentavos ? null : 'Escreva o valor, por exemplo 150,75.'),
    },
    {
      titulo: 'Quando vence?',
      ajuda: 'Toque no dia do vencimento.',
      conteudo: (
        <>
          <Calendario mes={mes} aoMudarMes={setMes} selecionado={vencimento} aoEscolher={setVencimento} hoje={hoje} />
          <Texto variante="destaque">Vence {porExtenso(vencimento)}</Texto>
        </>
      ),
    },
    {
      titulo: 'Ela vem todo mês?',
      ajuda: 'Se vier, quando você marcar como paga, o Aconchego já cria a do mês seguinte.',
      conteudo: (
        <Opcoes
          opcoes={[
            { valor: 'sim', rotulo: 'Sim, todo mês' },
            { valor: 'nao', rotulo: 'Não, só esta vez' },
          ]}
          marcadas={[recorrente ? 'sim' : 'nao']}
          aoTocar={(v) => setRecorrente(v === 'sim')}
        />
      ),
    },
    {
      titulo: 'Tem o código para pagar?',
      ajuda:
        'O número do boleto ou o Pix copia e cola. Se tiver, cole aqui para copiar depois na hora de pagar. Se não tiver, toque em Continuar.',
      conteudo: (
        <Campo rotulo="Código (opcional)" value={codigo} onChangeText={setCodigo} multiline maxLength={500} />
      ),
    },
    {
      titulo: 'Confira',
      conteudo: (
        <Cartao destaque>
          <Texto variante="destaque">{descricao.trim()}</Texto>
          <Texto>{rotuloCategoria(categoria)}</Texto>
          <Texto>{emCentavos ? reais(emCentavos) : ''}</Texto>
          <Texto>Vence em {completa(vencimento)}</Texto>
          <Texto>{recorrente ? 'Vem todo mês' : 'Só esta vez'}</Texto>
          <Texto>{codigo.trim() ? 'Com código para pagar' : 'Sem código'}</Texto>
        </Cartao>
      ),
    },
  ];

  return (
    <Passos
      passos={passos}
      rotuloConcluir="Salvar conta"
      enviando={enviando}
      erro={erro}
      aoCancelar={aoCancelar}
      aoConcluir={() =>
        emCentavos &&
        aoSalvar({
          descricao: descricao.trim(),
          categoria,
          centavos: emCentavos,
          vencimento,
          recorrente,
          codigo_pagamento: codigo.trim() || null,
        })
      }
    />
  );
}
