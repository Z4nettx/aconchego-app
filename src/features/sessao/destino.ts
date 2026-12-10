export type Papel = 'idoso' | 'responsavel';

export type Perfil = { id: string; papel: Papel; nome: string };

export type EstadoSessao = {
  /** Ainda lendo a sessão salva ou o perfil. */
  carregando: boolean;
  temSessao: boolean;
  /** `null`: a pessoa ainda não tem perfil. `undefined`: não deu para saber (sem internet e sem cache). */
  perfil: Perfil | null | undefined;
};

export type Grupo = 'auth' | 'idoso' | 'responsavel';

export type Destino = {
  grupo: Grupo;
  rota: '/(auth)/boas-vindas' | '/(auth)/cadastro' | '/(idoso)/inicio' | '/(responsavel)/idosos';
};

/**
 * Para onde o app deve levar a pessoa. `null` significa "ainda não dá para decidir":
 * a tela de espera continua, sem jogar quem tem conta de volta para o cadastro.
 */
export function destinoDe(estado: EstadoSessao): Destino | null {
  if (estado.carregando) return null;
  if (!estado.temSessao) return { grupo: 'auth', rota: '/(auth)/boas-vindas' };
  if (estado.perfil === undefined) return null;
  if (estado.perfil === null) return { grupo: 'auth', rota: '/(auth)/cadastro' };
  if (estado.perfil.papel === 'idoso') return { grupo: 'idoso', rota: '/(idoso)/inicio' };
  return { grupo: 'responsavel', rota: '/(responsavel)/idosos' };
}
