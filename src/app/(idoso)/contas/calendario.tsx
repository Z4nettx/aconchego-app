import { router } from 'expo-router';
import { useState } from 'react';

import { Calendario } from '@/components/Calendario';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { LEGENDA_PAGAMENTOS, marcasDePagamento } from '@/features/contas/organizar';
import { CartaoFatura, PortaoFaturas } from '@/features/contas/Partes';
import { useFaturas } from '@/features/contas/useFaturas';
import { useSessao } from '@/features/sessao/SessaoProvider';
import { hojeIso, mesDe, porExtenso } from '@/lib/datas';
import { modulos } from '@/theme/tokens';

const { cor: COR } = modulos.contas;

// RN-72: dias de vencimento marcados, com legenda escrita.
export default function CalendarioDePagamentos() {
  const idosoId = useSessao().sessao?.user.id ?? null;
  const contas = useFaturas(idosoId);
  const hoje = hojeIso();
  const [mes, setMes] = useState(mesDe(hoje));
  const [dia, setDia] = useState(hoje);

  return (
    <Tela
      titulo="Calendário de pagamentos"
      subtitulo="Toque num dia do calendário para ver as contas que vencem nele. Para voltar, toque em Voltar, lá em cima."
      aoVoltar={() => router.back()}
    >
      <PortaoFaturas contas={contas}>
        {(faturas) => {
          const doDia = faturas.filter((f) => f.vencimento === dia);
          return (
            <>
              <Calendario
                mes={mes}
                aoMudarMes={setMes}
                marcas={marcasDePagamento(faturas, hoje)}
                selecionado={dia}
                aoEscolher={setDia}
                hoje={hoje}
                cor={COR}
                legenda={Object.values(LEGENDA_PAGAMENTOS)}
              />
              <Texto variante="destaque" accessibilityRole="header" accessibilityLiveRegion="polite">
                {dia === hoje ? 'Hoje' : porExtenso(dia)}
              </Texto>
              {doDia.length === 0 ? <Texto suave>Nenhuma conta vence neste dia.</Texto> : null}
              {doDia.map((f) => (
                <CartaoFatura key={f.id} fatura={f} hoje={hoje} />
              ))}
            </>
          );
        }}
      </PortaoFaturas>
    </Tela>
  );
}
