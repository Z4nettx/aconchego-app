import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';

import { BotaoGrande } from '@/components/BotaoGrande';
import { Campo } from '@/components/Campo';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { OutraConta } from '@/features/cadastro/OutraConta';
import { useCadastro } from '@/features/cadastro/CadastroContext';
import { confirmarCodigo, reenviarCodigo } from '@/features/sessao/conta';
import { codigoSchema, emailSchema, erroDe } from '@/features/sessao/schemas';
import { useSessao } from '@/features/sessao/SessaoProvider';

/** O Supabase só aceita um novo envio para o mesmo e-mail depois de 60 segundos. */
const ESPERA_REENVIO_S = 60;

export default function VerificarEmail() {
  const { dados, mudar } = useCadastro();
  const { sessao } = useSessao();
  const [codigo, setCodigo] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [espera, setEspera] = useState(ESPERA_REENVIO_S);

  useEffect(() => {
    if (espera <= 0) return;
    const timer = setTimeout(() => setEspera((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [espera]);

  if (sessao || erroDe(emailSchema, dados.email)) return <Redirect href="/cadastro" />;
  const email = emailSchema.parse(dados.email);

  const confirmar = async () => {
    const problema = erroDe(codigoSchema, codigo);
    if (problema) return setErro(problema);
    setEnviando(true);
    setErro(null);
    // Dando certo, a sessão nasce e a navegação leva sozinha ao próximo passo.
    const resultado = await confirmarCodigo(email, codigo, dados.senha);
    setEnviando(false);
    setErro(resultado.erro);
  };

  const reenviar = async () => {
    setErro(null);
    setAviso(null);
    const resultado = await reenviarCodigo(email);
    if (resultado.erro) return setErro(resultado.erro);
    setAviso('Enviamos um novo código.');
    setEspera(ESPERA_REENVIO_S);
  };

  return (
    <Tela titulo="Confira o seu e-mail">
      <Texto>Enviamos um código de 6 números para {email}. Olhe também na caixa de spam.</Texto>
      <Campo
        rotulo="Código"
        placeholder="Digite o código que chegou no e-mail"
        value={codigo}
        // Aceita colar com espaços ou traços.
        onChangeText={(texto) => setCodigo(texto.replace(/\D/g, '').slice(0, 6))}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        erro={erro}
      />
      <BotaoGrande label={enviando ? 'Conferindo...' : 'Confirmar'} onPress={confirmar} desabilitado={enviando} />
      {aviso ? <Texto accessibilityRole="alert">{aviso}</Texto> : null}
      <BotaoGrande
        label={espera > 0 ? `Reenviar código em ${espera} s` : 'Reenviar código'}
        variante="secundario"
        onPress={reenviar}
        desabilitado={espera > 0}
      />
      <BotaoGrande
        label="Corrigir o e-mail"
        variante="secundario"
        onPress={() => {
          mudar({ passo: 'email' });
          router.dismissTo('/cadastro');
        }}
      />
      <OutraConta />
    </Tela>
  );
}
