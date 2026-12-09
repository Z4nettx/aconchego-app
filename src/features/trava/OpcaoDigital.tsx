import { useEffect, useState } from 'react';

import { Aviso } from '@/components/Aviso';
import { BotaoGrande } from '@/components/BotaoGrande';
import { Cartao } from '@/components/Cartao';
import { Texto } from '@/components/Texto';
import { useSessao } from '@/features/sessao/SessaoProvider';

import { biometriaDisponivel, desligarDigital, digitalLigada, ligarDigital } from './biometria';

/** Liga ou desliga a entrada pela digital neste aparelho. */
export function OpcaoDigital() {
  const usuarioId = useSessao().sessao?.user.id ?? null;
  const [disponivel, setDisponivel] = useState(false);
  const [ligada, setLigada] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!usuarioId) return;
    void biometriaDisponivel().then(setDisponivel).catch(() => setDisponivel(false));
    void digitalLigada(usuarioId).then(setLigada);
  }, [usuarioId]);

  if (!usuarioId || !disponivel) return null;

  const alternar = async () => {
    setErro(null);
    if (ligada) {
      await desligarDigital(usuarioId);
      return setLigada(false);
    }
    if (await ligarDigital(usuarioId)) setLigada(true);
    else setErro('Não deu para ligar a digital. Tente de novo.');
  };

  return (
    <Cartao>
      <Texto variante="destaque">Digital</Texto>
      <Texto>{ligada ? 'A digital abre o aplicativo neste celular.' : 'A digital está desligada neste celular.'}</Texto>
      <Aviso texto={erro} />
      <BotaoGrande
        label={ligada ? 'Desligar a digital' : 'Ligar a digital'}
        variante="secundario"
        onPress={() => void alternar()}
      />
    </Cartao>
  );
}
