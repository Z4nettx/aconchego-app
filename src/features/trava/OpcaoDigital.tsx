import { FingerprintPattern } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/Aviso';
import { BotaoGrande } from '@/components/BotaoGrande';
import { Cartao } from '@/components/Cartao';
import { IconeRedondo } from '@/components/IconeRedondo';
import { Texto } from '@/components/Texto';
import { useSessao } from '@/features/sessao/SessaoProvider';
import { useCorDoModulo } from '@/theme/CorDoModulo';
import { cores, espaco } from '@/theme/tokens';

import { biometriaDisponivel, desligarDigital, digitalLigada, ligarDigital } from './biometria';

/** Liga ou desliga a entrada pela digital neste aparelho. */
export function OpcaoDigital() {
  const usuarioId = useSessao().sessao?.user.id ?? null;
  const [disponivel, setDisponivel] = useState(false);
  const [ligada, setLigada] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const { cor, fundo } = useCorDoModulo();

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
      <View style={styles.cabecalho}>
        <IconeRedondo Icone={FingerprintPattern} cor={cor} fundo={fundo} />
        <Texto variante="destaque" accessibilityRole="header" style={styles.flex}>
          Digital
        </Texto>
      </View>
      <Texto>{ligada ? 'A digital abre o aplicativo neste celular.' : 'A digital está desligada neste celular.'}</Texto>
      <Aviso texto={erro} />
      <BotaoGrande
        label={ligada ? 'Desligar a digital' : 'Ligar a digital'}
        variante={ligada ? 'secundario' : 'primario'}
        icone={<FingerprintPattern size={24} color={ligada ? cor : cores.textoSobrePrimaria} />}
        onPress={() => void alternar()}
      />
    </Cartao>
  );
}

const styles = StyleSheet.create({
  cabecalho: { flexDirection: 'row', alignItems: 'center', gap: espaco.medio },
  flex: { flex: 1 },
});
