import { Texto } from '@/components/Texto';
import { cores } from '@/theme/tokens';

/** Mensagem de erro lida pelo leitor de tela assim que aparece. */
export function Aviso({ texto }: { texto: string | null }) {
  if (!texto) return null;
  return (
    <Texto accessibilityRole="alert" accessibilityLiveRegion="assertive" style={{ color: cores.perigo }}>
      {texto}
    </Texto>
  );
}
