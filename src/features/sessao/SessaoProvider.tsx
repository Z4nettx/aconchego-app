import type { Session } from '@supabase/supabase-js';
import { createContext, use, useCallback, useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { supabase } from '@/lib/supabase';

import type { Perfil } from './destino';
import { carregarPerfil } from './perfilRemoto';

/** Intervalo para tentar de novo quando não há internet nem cópia do perfil. */
const NOVA_TENTATIVA_MS = 10_000;

type Valor = {
  sessao: Session | null;
  /** Ver `EstadoSessao.perfil` em `destino.ts`. */
  perfil: Perfil | null | undefined;
  carregando: boolean;
  /** Não foi possível falar com o servidor; o app mostra o aviso e tenta de novo. */
  semInternet: boolean;
  /** Para depois do `criar_perfil`, quando o perfil passa a existir. */
  recarregarPerfil: () => Promise<void>;
};

const SessaoContext = createContext<Valor | null>(null);

/** Resultado guardado junto do dono, para o perfil de uma conta nunca aparecer em outra. */
type Lido = { usuarioId: string; perfil: Perfil | null | undefined; semInternet: boolean };

export function SessaoProvider({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<Session | null>(null);
  const [sessaoLida, setSessaoLida] = useState(false);
  const [lido, setLido] = useState<Lido | null>(null);
  const usuarioId = sessao?.user.id ?? null;

  useEffect(() => {
    // O primeiro evento (INITIAL_SESSION) traz a sessão salva no aparelho. Não chamar
    // outras funções do Supabase aqui dentro: pode travar o cliente.
    const { data } = supabase.auth.onAuthStateChange((_evento, nova) => {
      setSessao(nova);
      setSessaoLida(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const recarregarPerfil = useCallback(async () => {
    if (!usuarioId) return;
    const resultado = await carregarPerfil(usuarioId);
    setLido(
      resultado.tipo === 'ok'
        ? { usuarioId, perfil: resultado.perfil, semInternet: resultado.doCache }
        : { usuarioId, perfil: undefined, semInternet: true },
    );
  }, [usuarioId]);

  useEffect(() => {
    // O estado só muda depois da resposta do servidor, nunca de forma síncrona no efeito.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void recarregarPerfil();
  }, [recarregarPerfil]);

  const doUsuarioAtual = lido && lido.usuarioId === usuarioId ? lido : null;
  const semInternet = doUsuarioAtual?.semInternet ?? false;

  // Sem internet (ou usando a cópia salva): tenta de novo de tempos em tempos e ao voltar ao app.
  useEffect(() => {
    if (!semInternet) return;
    const timer = setInterval(() => void recarregarPerfil(), NOVA_TENTATIVA_MS);
    const assinatura = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') void recarregarPerfil();
    });
    return () => {
      clearInterval(timer);
      assinatura.remove();
    };
  }, [semInternet, recarregarPerfil]);

  const valor: Valor = {
    sessao,
    perfil: usuarioId ? doUsuarioAtual?.perfil : null,
    carregando: !sessaoLida || (usuarioId !== null && doUsuarioAtual === null),
    semInternet,
    recarregarPerfil,
  };

  return <SessaoContext value={valor}>{children}</SessaoContext>;
}

export function useSessao(): Valor {
  const valor = use(SessaoContext);
  if (!valor) throw new Error('useSessao precisa estar dentro de SessaoProvider');
  return valor;
}
