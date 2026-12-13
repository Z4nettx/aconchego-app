import { useCallback, useEffect, useState } from 'react';

import { Aviso } from '@/components/Aviso';
import { BotaoGrande } from '@/components/BotaoGrande';
import { Campo } from '@/components/Campo';
import { ConfirmarAcao } from '@/components/ConfirmarAcao';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { entrar } from '@/features/sessao/conta';
import { consumirEntradaRecente } from '@/features/sessao/entradaRecente';
import { MENSAGEM_GENERICA } from '@/lib/erros';

import { desligarDigital, digitalLigada, entrarComDigital } from './biometria';
import { conferirPinEntrada } from './pinEntrada';
import { TecladoPin } from './TecladoPin';
import { TAMANHO_PIN, conferirPin, criarPin, lerTrava, type Falha } from './trava';

type Props = {
  usuarioId: string;
  email: string;
  nome: string | null;
  aoLiberar: () => void;
  aoTrocarDeConta: () => Promise<void>;
};

const hora = (instante: number) =>
  new Date(instante).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

function avisoDaFalha(falha: Falha) {
  if (falha.tipo === 'bloqueado') {
    return `Foram 5 tentativas erradas. Tente de novo às ${hora(falha.ate)}, ou use a digital ou o e-mail e a senha.`;
  }
  return falha.restam === 1
    ? 'PIN errado. Resta 1 tentativa.'
    : `PIN errado. Restam ${falha.restam} tentativas.`;
}

/** Tela de entrada: digital (abre sozinha), PIN ou e-mail e senha (RN-62). */
export function TelaBloqueio({ usuarioId, email, nome, aoLiberar, aoTrocarDeConta }: Props) {
  const [modo, setModo] = useState<'pin' | 'senha'>('pin');
  const [pin, setPin] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [temDigital, setTemDigital] = useState(false);
  const [trocando, setTrocando] = useState(false);

  const usarDigital = useCallback(async () => {
    const resultado = await entrarComDigital(usuarioId);
    if (resultado === 'ok') return aoLiberar();
    if (resultado === 'cancelado') return;
    if (resultado === 'invalidada') {
      await desligarDigital(usuarioId);
      setTemDigital(false);
      return setErro('As digitais do celular mudaram. Entre com o PIN e ligue a digital de novo em Configurações.');
    }
    setErro('Não reconhecemos a digital. Use o PIN.');
  }, [usuarioId, aoLiberar]);

  useEffect(() => {
    let ativo = true;
    void digitalLigada(usuarioId).then((ligada) => {
      if (!ativo || !ligada) return;
      setTemDigital(true);
      void usarDigital();
    });
    return () => {
      ativo = false;
    };
  }, [usuarioId, usarDigital]);

  const digitar = async (valor: string) => {
    setPin(valor);
    setErro(null);
    if (valor.length < TAMANHO_PIN) return;

    setOcupado(true);
    try {
      let resultado = await conferirPinEntrada(valor);
      // Sem internet, confere com a cópia guardada neste aparelho.
      if (resultado.tipo === 'sem-internet') {
        if (!(await lerTrava(usuarioId))) {
          setPin('');
          return setErro('Sem internet. Conecte o celular para entrar com o PIN.');
        }
        resultado = await conferirPin(usuarioId, valor);
      } else if (resultado.tipo === 'ok') {
        await criarPin(usuarioId, valor);
      }
      if (resultado.tipo === 'ok') return aoLiberar();
      setPin('');
      setErro(avisoDaFalha(resultado as Falha));
    } catch {
      setPin('');
      setErro(MENSAGEM_GENERICA);
    } finally {
      setOcupado(false);
    }
  };

  const entrarComSenha = async () => {
    setOcupado(true);
    setErro(null);
    const resultado = await entrar(email, senha);
    consumirEntradaRecente();
    setOcupado(false);
    if (!resultado.erro) return aoLiberar();
    setSenha('');
    setErro(resultado.erro);
  };

  const trocarModo = () => {
    setModo((atual) => (atual === 'pin' ? 'senha' : 'pin'));
    setPin('');
    setSenha('');
    setErro(null);
  };

  const primeiroNome = nome?.trim().split(/\s+/)[0];

  return (
    <Tela
      titulo={primeiroNome ? `Olá, ${primeiroNome}` : 'Aconchego'}
      subtitulo={modo === 'pin' ? 'Digite o seu PIN de entrada.' : `Entre com a senha de ${email}.`}
    >
      {modo === 'pin' ? (
        <>
          <Aviso texto={erro} />
          <TecladoPin valor={pin} aoMudar={(v) => void digitar(v)} desativado={ocupado} />
          {ocupado ? <Texto suave>Conferindo...</Texto> : null}
          {temDigital ? <BotaoGrande label="Usar a digital" onPress={() => void usarDigital()} /> : null}
          <BotaoGrande label="Esqueci o PIN" variante="secundario" onPress={trocarModo} />
        </>
      ) : (
        <>
          <Campo
            rotulo="Senha"
            placeholder="Digite a sua senha aqui"
            value={senha}
            onChangeText={setSenha}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="current-password"
            erro={erro}
          />
          <BotaoGrande
            label={ocupado ? 'Entrando...' : 'Entrar'}
            onPress={() => void entrarComSenha()}
            desabilitado={ocupado || !senha}
          />
          <BotaoGrande label="Usar o PIN" variante="secundario" onPress={trocarModo} />
        </>
      )}
      <BotaoGrande label="Entrar em outra conta" variante="secundario" onPress={() => setTrocando(true)} />
      <ConfirmarAcao
        visivel={trocando}
        titulo="Entrar em outra conta?"
        mensagem="Esta conta sai deste celular. O PIN dela continua guardado e vale quando ela voltar."
        rotuloConfirmar="Sim, outra conta"
        onConfirmar={() => void aoTrocarDeConta()}
        onCancelar={() => setTrocando(false)}
      />
    </Tela>
  );
}
