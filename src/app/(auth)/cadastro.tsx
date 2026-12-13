import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';

import { BotaoGrande } from '@/components/BotaoGrande';
import { Campo } from '@/components/Campo';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { OutraConta } from '@/features/cadastro/OutraConta';
import { useCadastro, type PassoCadastro } from '@/features/cadastro/CadastroContext';
import { cadastrar } from '@/features/sessao/conta';
import { emailSchema, erroDe, nomeSchema, senhaSchema } from '@/features/sessao/schemas';
import { useSessao } from '@/features/sessao/SessaoProvider';
import { cores } from '@/theme/tokens';

export default function Cadastro() {
  const { dados, mudar, limpar } = useCadastro();
  const { sessao } = useSessao();
  const [erro, setErro] = useState<string | null>(null);
  const [jaTemConta, setJaTemConta] = useState(false);
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [enviando, setEnviando] = useState(false);

  // Rascunho de outra pessoa neste celular não serve para a conta que entrou (RN-46).
  const emailDaConta = sessao?.user.email?.toLowerCase();
  const deOutraPessoa =
    !!emailDaConta && !!dados.email && dados.email.trim().toLowerCase() !== emailDaConta;
  useEffect(() => {
    if (deOutraPessoa) limpar();
  }, [deOutraPessoa, limpar]);

  if (deOutraPessoa) return <Tela titulo="Cadastro">{null}</Tela>;

  const ir = (passo: PassoCadastro) => {
    setErro(null);
    setJaTemConta(false);
    mudar({ passo });
  };

  const avancar = (problema: string | null, proximo: PassoCadastro) =>
    problema ? setErro(problema) : ir(proximo);

  // Já passou do código (ou entrou numa conta sem perfil): falta só terminar.
  if (sessao) {
    if (!dados.papel) {
      return (
        <Tela titulo="Falta pouco">
          <Texto>Quem vai usar o aplicativo neste celular?</Texto>
          <BotaoGrande label="Sou eu quem vai usar" onPress={() => mudar({ papel: 'idoso', passo: 'nome' })} />
          <BotaoGrande label="Vou cuidar de alguém" onPress={() => mudar({ papel: 'responsavel', passo: 'nome' })} />
          <OutraConta />
        </Tela>
      );
    }
    if (dados.passo !== 'nome' && !erroDe(nomeSchema, dados.nome)) return <Redirect href="/termos" />;
  } else if (!dados.papel) {
    return <Redirect href="/boas-vindas" />;
  }

  if (dados.passo === 'nome') {
    return (
      <Tela titulo="Cadastro">
        <Campo
          rotulo="Qual é o seu nome?"
          placeholder="Escreva o seu nome aqui"
          value={dados.nome}
          onChangeText={(nome) => mudar({ nome })}
          autoCapitalize="words"
          autoComplete="name"
          erro={erro}
        />
        <BotaoGrande
          label="Continuar"
          onPress={() => avancar(erroDe(nomeSchema, dados.nome), sessao ? 'termos' : 'email')}
        />
        <OutraConta />
      </Tela>
    );
  }

  if (dados.passo === 'email') {
    return (
      <Tela titulo="Cadastro">
        <Campo
          rotulo="Qual é o seu e-mail?"
          placeholder="Escreva o seu e-mail aqui"
          value={dados.email}
          onChangeText={(email) => mudar({ email })}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          erro={erro}
        />
        <BotaoGrande
          label="Continuar"
          onPress={() => avancar(erroDe(emailSchema, dados.email), 'conferir-email')}
        />
        <BotaoGrande label="Voltar" variante="secundario" onPress={() => ir('nome')} />
        <OutraConta />
      </Tela>
    );
  }

  if (dados.passo === 'senha') {
    const enviar = async () => {
      const problema = erroDe(senhaSchema, dados.senha);
      if (problema) return setErro(problema);
      setEnviando(true);
      setErro(null);
      const resultado = await cadastrar(emailSchema.parse(dados.email), dados.senha);
      setEnviando(false);
      if (resultado.erro) {
        setJaTemConta(resultado.codigo === 'user_already_exists');
        return setErro(resultado.erro);
      }
      // A senha segue só na memória até o código ser confirmado.
      mudar({ passo: 'codigo' });
      router.push('/verificar-email');
    };

    return (
      <Tela titulo="Cadastro">
        <Texto>Crie uma senha com pelo menos 8 letras ou números.</Texto>
        <Campo
          rotulo="Senha"
          placeholder="Crie uma senha aqui"
          value={dados.senha}
          onChangeText={(senha) => mudar({ senha })}
          secureTextEntry={!mostrarSenha}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          erro={erro}
        />
        <BotaoGrande
          label={mostrarSenha ? 'Esconder senha' : 'Mostrar senha'}
          variante="secundario"
          onPress={() => setMostrarSenha((v) => !v)}
        />
        <BotaoGrande label={enviando ? 'Enviando...' : 'Continuar'} onPress={enviar} desabilitado={enviando} />
        {jaTemConta ? <BotaoGrande label="Entrar" onPress={() => router.push('/entrar')} /> : null}
        <BotaoGrande label="Voltar" variante="secundario" onPress={() => ir('conferir-email')} />
        <OutraConta />
      </Tela>
    );
  }

  // 'conferir-email' (RN-52); também é para onde volta quem veio da tela do código.
  return (
    <Tela titulo="Este e-mail está certo?">
      <Texto variante="titulo" style={{ color: cores.primaria }}>
        {dados.email.trim().toLowerCase()}
      </Texto>
      <BotaoGrande label="Sim, está certo" onPress={() => ir('senha')} />
      <BotaoGrande label="Corrigir" variante="secundario" onPress={() => ir('email')} />
      <OutraConta />
    </Tela>
  );
}
