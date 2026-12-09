import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { useSessao } from '@/features/sessao/SessaoProvider';
import { SEM_USUARIO, lerRascunho, limparRascunho, salvarRascunho } from '@/lib/persistencia';

export const ATRASO_GRAVACAO_MS = 300;

type Opcoes<T> = {
  /** Campos que nunca vão para o disco, como a senha (RN-45). */
  excluir?: readonly (keyof T)[];
};

type Definir<T> = (novo: T | ((anterior: T) => T)) => void;

function semCampos<T extends object>(valor: T, campos: readonly (keyof T)[]): Partial<T> {
  const copia: Partial<T> = { ...valor };
  for (const campo of campos) delete copia[campo];
  return copia;
}

/**
 * Estado de formulário que sobrevive ao app ser fechado (RN-43). Devolve
 * `[valor, definir, limpar, restaurado]`.
 */
export function useRascunho<T extends object>(
  nome: string,
  valorInicial: T,
  opcoes: Opcoes<T> = {},
): [T, Definir<T>, () => void, boolean] {
  const usuarioId = useSessao().sessao?.user.id ?? SEM_USUARIO;
  const dono = `${usuarioId}/${nome}`;
  // Fixos desde a primeira montagem: quem chama costuma passar objetos novos a cada render.
  const [inicial] = useState(valorInicial);
  const [excluir] = useState(opcoes.excluir ?? []);
  const [estado, setEstado] = useState({ dono, valor: inicial, restaurado: false });

  const atual = useRef(inicial);
  const pendente = useRef(false);
  const descartado = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const gravarAgora = useCallback(() => {
    clearTimeout(timer.current);
    if (!pendente.current) return;
    pendente.current = false;
    void salvarRascunho(usuarioId, nome, semCampos(atual.current, excluir));
  }, [usuarioId, nome, excluir]);

  useEffect(() => {
    let ativo = true;
    atual.current = inicial;
    descartado.current = false;

    void lerRascunho<Partial<T>>(usuarioId, nome).then((salvo) => {
      if (!ativo || descartado.current || !salvo) return;
      const restaurado: T = { ...inicial, ...semCampos(salvo as T, excluir) };
      // O que foi digitado enquanto o disco era lido vale mais que o salvo.
      for (const campo of Object.keys(atual.current) as (keyof T)[]) {
        if (atual.current[campo] !== inicial[campo]) restaurado[campo] = atual.current[campo];
      }
      atual.current = restaurado;
      setEstado({ dono: `${usuarioId}/${nome}`, valor: restaurado, restaurado: true });
    });

    // O sistema pode matar o app logo depois de ele sair da frente: grava sem esperar.
    const assinatura = AppState.addEventListener('change', (situacao) => {
      if (situacao === 'background' || situacao === 'inactive') gravarAgora();
    });

    return () => {
      ativo = false;
      assinatura.remove();
      gravarAgora();
    };
  }, [usuarioId, nome, inicial, excluir, gravarAgora]);

  const definir = useCallback<Definir<T>>(
    (novo) => {
      const valor = typeof novo === 'function' ? (novo as (a: T) => T)(atual.current) : novo;
      atual.current = valor;
      pendente.current = true;
      setEstado((e) => ({ dono, valor, restaurado: e.dono === dono && e.restaurado }));
      clearTimeout(timer.current);
      timer.current = setTimeout(gravarAgora, ATRASO_GRAVACAO_MS);
    },
    [dono, gravarAgora],
  );

  /** Para quando a tarefa termina ou a pessoa toca em "Descartar" (RN-44). */
  const limpar = useCallback(() => {
    clearTimeout(timer.current);
    pendente.current = false;
    descartado.current = true;
    atual.current = inicial;
    setEstado({ dono, valor: inicial, restaurado: false });
    void limparRascunho(usuarioId, nome);
  }, [dono, inicial, usuarioId, nome]);

  // Trocou de conta: nunca mostrar o que era da conta anterior, nem por um instante.
  const doDono = estado.dono === dono;
  return [doDono ? estado.valor : inicial, definir, limpar, doDono && estado.restaurado];
}
