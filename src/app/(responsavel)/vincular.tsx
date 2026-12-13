import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import { BotaoGrande } from '@/components/BotaoGrande';
import { Campo } from '@/components/Campo';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { normalizarPin } from '@/features/vinculo/normalizarPin';
import { mensagemDeErro } from '@/lib/erros';
import { supabase } from '@/lib/supabase';

// A regra de verdade é do banco (RN-10); aqui o botão só descansa junto.
const ESPERA_MS = 15 * 60_000;

export default function Vincular() {
  const [pin, setPin] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [esperando, setEsperando] = useState(false);
  const [aguardando, setAguardando] = useState<string | null>(null);

  useEffect(() => {
    if (!esperando) return;
    const timer = setTimeout(() => setEsperando(false), ESPERA_MS);
    return () => clearTimeout(timer);
  }, [esperando]);

  const vincular = async () => {
    if (pin.length < 6) return setErro('Digite os 6 números.');
    setEnviando(true);
    setErro(null);
    const { data, error } = await supabase.rpc('solicitar_vinculo', { p_pin: pin });
    setEnviando(false);
    // A função devolve o erro de regra na coluna `erro`, sem lançar.
    const resposta = (data as { idoso_nome: string | null; erro: string | null }[] | null)?.[0];
    const codigo = error ?? resposta?.erro ?? (resposta ? null : 'DESCONHECIDO');
    if (codigo) {
      if (codigo === 'MUITAS_TENTATIVAS') setEsperando(true);
      return setErro(mensagemDeErro(codigo));
    }
    setAguardando(resposta?.idoso_nome ?? 'o idoso');
  };

  if (aguardando) {
    return (
      <Tela titulo="Pedido enviado">
        <Texto variante="destaque">Aguardando o aceite de {aguardando}.</Texto>
        <Texto>
          {aguardando} vai ver uma pergunta no celular dela. Quando ela tocar em &quot;Sim&quot;, você
          passa a acompanhar os remédios dela.
        </Texto>
        <BotaoGrande label="Voltar para a lista" onPress={() => router.back()} />
      </Tela>
    );
  }

  return (
    <Tela
      titulo="Vincular idoso"
      subtitulo="Peça para a pessoa abrir o Aconchego e dizer o número de 6 dígitos que aparece na tela inicial dela."
    >
      <Campo
        rotulo="Número de 6 dígitos"
        placeholder="Digite o número do idoso aqui"
        value={pin}
        onChangeText={(texto) => setPin(normalizarPin(texto))}
        keyboardType="number-pad"
        erro={erro}
      />
      <BotaoGrande
        label={enviando ? 'Enviando...' : 'Vincular'}
        onPress={() => void vincular()}
        desabilitado={enviando || esperando}
      />
      <BotaoGrande label="Voltar" variante="secundario" onPress={() => router.back()} />
    </Tela>
  );
}
