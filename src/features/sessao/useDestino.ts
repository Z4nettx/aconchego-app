import { destinoDe, type Destino } from './destino';
import { useSessao } from './SessaoProvider';

/** Destino da pessoa agora, a partir da sessão e do perfil. */
export function useDestino(): Destino | null {
  const { carregando, sessao, perfil } = useSessao();
  return destinoDe({ carregando, temSessao: sessao !== null, perfil });
}
