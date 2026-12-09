import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState, Modal } from 'react-native';

import { Tela } from '@/components/Tela';
import { consumirEntradaRecente } from '@/features/sessao/entradaRecente';
import { useSessao } from '@/features/sessao/SessaoProvider';
import { useDestino } from '@/features/sessao/useDestino';
import { limparDadosDoUsuario } from '@/lib/persistencia';
import { supabase } from '@/lib/supabase';

import { TelaBloqueio } from './TelaBloqueio';
import { TelaCriarPin } from './TelaCriarPin';
import { temPinEntrada } from './pinEntrada';
import { deveBloquear, lerTrava } from './trava';

type Situacao = 'bloqueado' | 'criar' | 'livre';

const Contexto = createContext({ sair: () => {}, liberado: true });

/**
 * `sair` leva à tela de entrada; a conta, o PIN e a digital continuam no aparelho.
 * `liberado` é falso enquanto a trava cobre o app.
 */
export const useTrava = () => useContext(Contexto);

/**
 * Digital ou PIN para abrir o app (RN-62 a RN-65). A trava é um `Modal` por cima das
 * telas, que continuam montadas: o que a pessoa estava preenchendo não se perde.
 */
export function TravaProvider({ children }: { children: ReactNode }) {
  const { sessao, perfil } = useSessao();
  const usuarioId = sessao?.user.id ?? null;
  const destino = useDestino();
  // Só conta pronta tem trava: durante o cadastro não há o que proteger.
  const precisa = usuarioId !== null && destino !== null && destino.grupo !== 'auth';

  const [estado, setEstado] = useState<{ usuarioId: string; situacao: Situacao } | null>(null);
  const situacao = estado && estado.usuarioId === usuarioId ? estado.situacao : null;

  const avaliado = useRef<string | null>(null);
  const atual = useRef<Situacao | null>(null);
  useEffect(() => {
    atual.current = situacao;
  }, [situacao]);

  useEffect(() => {
    if (!usuarioId) {
      avaliado.current = null;
      return;
    }
    // Uma vez por conta e por abertura; depois quem manda é o `AppState`.
    if (!precisa || avaliado.current === usuarioId) return;
    avaliado.current = usuarioId;

    const recente = consumirEntradaRecente();
    const avaliar = async (): Promise<Situacao> => {
      // A cópia local responde sem internet; sem ela, pergunta ao banco.
      const tem = (await lerTrava(usuarioId).catch(() => null)) ? true : await temPinEntrada();
      if (tem === false) return 'criar';
      // Acabou de digitar a senha: não pede o PIN em seguida.
      return recente && tem ? 'livre' : 'bloqueado';
    };
    void avaliar()
      .catch((): Situacao => 'bloqueado')
      .then((nova) => setEstado({ usuarioId, situacao: nova }));
  }, [usuarioId, precisa]);

  useEffect(() => {
    if (!usuarioId) return;
    let saiuEm: number | null = null;

    const assinatura = AppState.addEventListener('change', (app) => {
      if (app === 'background') {
        // Sair com o app já bloqueado não pode renovar a tolerância.
        if (atual.current === 'livre') saiuEm = Date.now();
      } else if (app === 'active' && saiuEm !== null && atual.current === 'livre') {
        if (deveBloquear(saiuEm, Date.now())) {
          atual.current = 'bloqueado';
          setEstado({ usuarioId, situacao: 'bloqueado' });
        }
        saiuEm = null;
      }
    });
    return () => assinatura.remove();
  }, [usuarioId]);

  const liberar = useCallback(() => {
    if (usuarioId) setEstado({ usuarioId, situacao: 'livre' });
  }, [usuarioId]);

  const sair = useCallback(() => {
    if (usuarioId) setEstado({ usuarioId, situacao: 'bloqueado' });
  }, [usuarioId]);

  /** A conta sai do aparelho com os dados locais dela (RN-66). O PIN fica no banco. */
  const trocarDeConta = useCallback(async () => {
    if (!usuarioId) return;
    await supabase.auth.signOut({ scope: 'local' });
    await limparDadosDoUsuario(usuarioId);
    setEstado(null);
  }, [usuarioId]);

  return (
    <Contexto.Provider value={{ sair, liberado: !precisa || situacao === 'livre' }}>
      {children}
      <Modal visible={precisa && situacao !== 'livre'} onRequestClose={() => {}}>
        {usuarioId && situacao === 'bloqueado' ? (
          <TelaBloqueio
            usuarioId={usuarioId}
            email={sessao?.user.email ?? ''}
            nome={perfil?.nome ?? null}
            aoLiberar={liberar}
            aoTrocarDeConta={trocarDeConta}
          />
        ) : usuarioId && situacao === 'criar' ? (
          <TelaCriarPin
            usuarioId={usuarioId}
            aoTerminar={liberar}
            aoJaTer={() => setEstado({ usuarioId, situacao: 'bloqueado' })}
          />
        ) : (
          <Tela titulo="Aconchego">{null}</Tela>
        )}
      </Modal>
    </Contexto.Provider>
  );
}
