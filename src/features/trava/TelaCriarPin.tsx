import { useState } from 'react';

import { Aviso } from '@/components/Aviso';
import { BotaoGrande } from '@/components/BotaoGrande';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';

import { biometriaDisponivel, ligarDigital } from './biometria';
import { definirPinEntrada } from './pinEntrada';
import { TecladoPin } from './TecladoPin';
import { TAMANHO_PIN, criarPin } from './trava';

type Passo = 'novo' | 'repetir' | 'digital';

type Props = {
  usuarioId: string;
  aoTerminar: () => void;
  /** O banco já tinha um PIN (criado em outro aparelho): vai para a tela de entrada. */
  aoJaTer: () => void;
};

/** Criado uma vez por conta e guardado no banco (RN-62, RN-65). */
export function TelaCriarPin({ usuarioId, aoTerminar, aoJaTer }: Props) {
  const [passo, setPasso] = useState<Passo>('novo');
  const [primeiro, setPrimeiro] = useState('');
  const [pin, setPin] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const digitar = async (valor: string) => {
    setPin(valor);
    setErro(null);
    if (valor.length < TAMANHO_PIN) return;

    setPin('');
    if (passo === 'novo') {
      setPrimeiro(valor);
      return setPasso('repetir');
    }
    if (valor !== primeiro) {
      setErro('Os números não são iguais. Escolha o PIN de novo.');
      return setPasso('novo');
    }

    setOcupado(true);
    const resultado = await definirPinEntrada(valor);
    setOcupado(false);
    if (resultado.codigo === 'PIN_JA_DEFINIDO') return aoJaTer();
    if (resultado.erro) {
      setErro(resultado.erro);
      return setPasso('novo');
    }
    await criarPin(usuarioId, valor);
    if (await biometriaDisponivel().catch(() => false)) return setPasso('digital');
    aoTerminar();
  };

  if (passo === 'digital') {
    const ativar = async () => {
      if (await ligarDigital(usuarioId)) aoTerminar();
      else setErro('Não deu para ligar a digital. Você pode tentar depois em Configurações.');
    };
    return (
      <Tela titulo="PIN criado" subtitulo="Quer entrar também com a digital?">
        <Texto>Com a digital você abre o Aconchego sem digitar o PIN.</Texto>
        <Aviso texto={erro} />
        <BotaoGrande label="Quero usar a digital" onPress={() => void ativar()} />
        <BotaoGrande label="Agora não" variante="secundario" onPress={aoTerminar} />
      </Tela>
    );
  }

  return (
    <Tela
      titulo={passo === 'novo' ? 'Crie o seu PIN' : 'Confirme o PIN'}
      subtitulo={
        passo === 'novo'
          ? 'Escolha 6 números. Você vai usar este PIN para abrir o aplicativo, em qualquer celular.'
          : 'Digite os mesmos 6 números mais uma vez.'
      }
    >
      <Aviso texto={erro} />
      <TecladoPin valor={pin} aoMudar={(v) => void digitar(v)} desativado={ocupado} />
      {ocupado ? <Texto suave>Guardando...</Texto> : null}
    </Tela>
  );
}
