import { useState } from 'react';

import { Calendario } from '@/components/Calendario';
import { Campo } from '@/components/Campo';
import { Cartao } from '@/components/Cartao';
import { Passos } from '@/components/Passos';
import { Texto } from '@/components/Texto';
import { completa, horaCurta, mesDe, porExtenso } from '@/lib/datas';

import type { Consulta } from './agenda';
import { SeletorHorario } from './SeletorHorario';

export type ValoresConsulta = Pick<Consulta, 'data' | 'hora' | 'com_quem' | 'local'>;

type Props = {
  hoje: string;
  /** Dia já escolhido no calendário, para consulta nova. */
  dataInicial?: string;
  inicial?: Consulta;
  enviando: boolean;
  erro: string | null;
  aoSalvar: (valores: ValoresConsulta) => void;
  aoCancelar: () => void;
};

/** Consulta: com quem, dia, hora e local (RN-71). */
export function FormConsulta({ hoje, dataInicial, inicial, enviando, erro, aoSalvar, aoCancelar }: Props) {
  const [comQuem, setComQuem] = useState(inicial?.com_quem ?? '');
  const [data, setData] = useState(inicial?.data ?? dataInicial ?? hoje);
  const [mes, setMes] = useState(mesDe(inicial?.data ?? dataInicial ?? hoje));
  const [hora, setHora] = useState(inicial ? horaCurta(inicial.hora) : '09:00');
  const [local, setLocal] = useState(inicial?.local ?? '');

  const passos = [
    {
      titulo: 'Com quem é a consulta?',
      ajuda: 'O nome do médico ou a especialidade. Por exemplo: Dr. Paulo, cardiologista.',
      conteudo: <Campo rotulo="Com quem" value={comQuem} onChangeText={setComQuem} maxLength={80} autoFocus />,
      validar: () => (comQuem.trim() ? null : 'Escreva com quem é a consulta.'),
    },
    {
      titulo: 'Que dia?',
      ajuda: 'Toque no dia da consulta.',
      conteudo: (
        <>
          <Calendario
            mes={mes}
            aoMudarMes={setMes}
            selecionado={data}
            aoEscolher={setData}
            hoje={hoje}
          />
          <Texto variante="destaque">Dia escolhido: {porExtenso(data)}</Texto>
        </>
      ),
    },
    {
      titulo: 'Que horas?',
      conteudo: <SeletorHorario rotulo="Horário da consulta" valor={hora} aoMudar={setHora} />,
    },
    {
      titulo: 'Onde?',
      ajuda: 'O nome da clínica ou o endereço. Se não souber, toque em Continuar.',
      conteudo: <Campo rotulo="Local (opcional)" value={local} onChangeText={setLocal} maxLength={120} />,
    },
    {
      titulo: 'Confira',
      conteudo: (
        <Cartao destaque>
          <Texto variante="destaque">{comQuem.trim()}</Texto>
          <Texto>
            {completa(data)}, às {hora}
          </Texto>
          {local.trim() ? <Texto>{local.trim()}</Texto> : null}
        </Cartao>
      ),
    },
  ];

  return (
    <Passos
      passos={passos}
      rotuloConcluir="Salvar consulta"
      enviando={enviando}
      erro={erro}
      aoCancelar={aoCancelar}
      aoConcluir={() =>
        aoSalvar({ com_quem: comQuem.trim(), data, hora, local: local.trim() || null })
      }
    />
  );
}
