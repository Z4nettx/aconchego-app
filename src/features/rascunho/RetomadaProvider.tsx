import { router, useGlobalSearchParams, usePathname, useSegments, type Href } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';

import type { Grupo } from '@/features/sessao/destino';
import { useSessao } from '@/features/sessao/SessaoProvider';
import { useDestino } from '@/features/sessao/useDestino';
import { SEM_USUARIO, lerRascunho, salvarRascunho } from '@/lib/persistencia';

import { apenasTexto, decidirRotaInicial, type RotaSalva } from './decidirRotaInicial';

export const NOME_ULTIMA_ROTA = 'ultima-rota';

const GRUPOS: Record<string, Grupo> = {
  '(auth)': 'auth',
  '(idoso)': 'idoso',
  '(responsavel)': 'responsavel',
};

/** "/(idoso)/pin" vira "/pin", que é o formato de `usePathname`. */
const semGrupo = (rota: string) => rota.replace(/\/\([^)]+\)/g, '');

/**
 * Guarda a tela em que a pessoa está e, na abertura do app, volta para ela. A volta é
 * um `push` sobre a tela inicial, para o botão voltar levar ao Início e não fechar o app.
 * Fica acima da navegação para rodar uma única vez por abertura.
 */
export function RetomadaProvider({ children }: { children: ReactNode }) {
  const usuarioId = useSessao().sessao?.user.id ?? SEM_USUARIO;
  const destino = useDestino();
  const caminho = usePathname();
  const grupo = GRUPOS[useSegments()[0] ?? ''] ?? null;
  const parametros = JSON.stringify(apenasTexto(useGlobalSearchParams()));

  const iniciou = useRef(false);
  const [retomada, setRetomada] = useState(false);

  useEffect(() => {
    // Em "/" o redirecionamento por sessão ainda não aconteceu.
    if (iniciou.current || !destino || caminho === '/') return;
    iniciou.current = true;
    const inicio = semGrupo(destino.rota);

    void lerRascunho<RotaSalva>(usuarioId, NOME_ULTIMA_ROTA).then((salva) => {
      const rota = decidirRotaInicial(salva, destino.grupo, __DEV__);
      // Fora da tela inicial, a pessoa veio por um link: não mexer.
      if (rota && caminho === inicio && rota.pathname !== inicio) {
        router.push(rota as Href);
      }
      setRetomada(true);
    });
  }, [destino, caminho, usuarioId]);

  useEffect(() => {
    // Antes de ler a rota salva, gravar aqui a apagaria.
    if (!retomada || caminho === '/') return;
    const atual: RotaSalva = { caminho, grupo, parametros: JSON.parse(parametros) };
    void salvarRascunho(usuarioId, NOME_ULTIMA_ROTA, atual);
  }, [retomada, caminho, grupo, parametros, usuarioId]);

  return children;
}
