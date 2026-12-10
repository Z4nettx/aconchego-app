import { router, useLocalSearchParams } from 'expo-router';

import { TelaConversa } from '@/features/conversa/TelaConversa';
import { useSessao } from '@/features/sessao/SessaoProvider';

export default function ConversaComCuidador() {
  const { id, nome } = useLocalSearchParams<{ id: string; nome?: string }>();
  const meuId = useSessao().sessao?.user.id;
  if (!meuId) return null;
  return <TelaConversa vinculoId={id} meuId={meuId} nome={nome ?? 'Cuidador'} aoVoltar={() => router.back()} />;
}
