import { router } from 'expo-router';
import { useState } from 'react';

import { BotaoGrande } from '@/components/BotaoGrande';
import { Campo } from '@/components/Campo';
import { Tela } from '@/components/Tela';
import { useCadastro } from '@/features/cadastro/CadastroContext';
import { entrar, reenviarCodigo } from '@/features/sessao/conta';
import { emailSchema, erroDe } from '@/features/sessao/schemas';

export default function Entrar() {
  const { mudar } = useCadastro();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const enviar = async () => {
    const problema = erroDe(emailSchema, email) ?? (senha ? null : 'Escreva a sua senha.');
    if (problema) return setErro(problema);
    const limpo = emailSchema.parse(email);
    setEnviando(true);
    setErro(null);
    const resultado = await entrar(limpo, senha);
    // Conta sem e-mail verificado cai no passo do código (RN-53).
    if (resultado.codigo === 'email_not_confirmed') {
      await reenviarCodigo(limpo);
      mudar({ email: limpo, passo: 'codigo' });
      setEnviando(false);
      return router.push('/verificar-email');
    }
    setEnviando(false);
    setErro(resultado.erro);
  };

  return (
    <Tela titulo="Entrar">
      <Campo
        rotulo="E-mail"
        placeholder="Escreva o seu e-mail aqui"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
      />
      <Campo
        rotulo="Senha"
        placeholder="Digite a sua senha aqui"
        value={senha}
        onChangeText={setSenha}
        secureTextEntry={!mostrarSenha}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="current-password"
        erro={erro}
      />
      <BotaoGrande
        label={mostrarSenha ? 'Esconder senha' : 'Mostrar senha'}
        variante="secundario"
        onPress={() => setMostrarSenha((v) => !v)}
      />
      <BotaoGrande label={enviando ? 'Entrando...' : 'Entrar'} onPress={enviar} desabilitado={enviando} />
      <BotaoGrande label="Voltar" variante="secundario" onPress={() => router.back()} />
    </Tela>
  );
}
