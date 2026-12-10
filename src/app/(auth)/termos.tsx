import { Redirect, router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { BotaoGrande } from '@/components/BotaoGrande';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { POLITICA_DE_PRIVACIDADE } from '@/content/legal/politica-de-privacidade';
import { TERMOS_DE_USO } from '@/content/legal/termos-de-uso';
import { OutraConta } from '@/features/cadastro/OutraConta';
import { useCadastro } from '@/features/cadastro/CadastroContext';
import { useConcluirCadastro } from '@/features/cadastro/useConcluirCadastro';
import { useSessao } from '@/features/sessao/SessaoProvider';
import { ALVO_MINIMO, cores, espaco, raio } from '@/theme/tokens';

export default function Termos() {
  const { dados, mudar } = useCadastro();
  const { sessao } = useSessao();
  const { concluir, erro, enviando } = useConcluirCadastro();

  if (!sessao) return <Redirect href="/cadastro" />;

  const aceito = dados.aceitouTermos;

  return (
    <Tela titulo="Termos de Uso">
      {TERMOS_DE_USO.map((paragrafo) => (
        <Texto key={paragrafo}>{paragrafo}</Texto>
      ))}
      <Texto variante="titulo" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
        Política de Privacidade
      </Texto>
      {POLITICA_DE_PRIVACIDADE.map((paragrafo) => (
        <Texto key={paragrafo}>{paragrafo}</Texto>
      ))}

      {/* RN-54: a caixa começa desmarcada. */}
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: aceito }}
        onPress={() => mudar({ aceitouTermos: !aceito })}
        style={styles.caixa}
      >
        <Texto variante="destaque" style={styles.marca}>
          {aceito ? '☑' : '☐'}
        </Texto>
        <Texto variante="destaque" style={styles.rotulo}>
          Li e aceito os Termos e a Política
        </Texto>
      </Pressable>

      {erro ? <Texto accessibilityRole="alert" style={{ color: cores.perigo }}>{erro}</Texto> : null}
      <BotaoGrande
        label={enviando ? 'Enviando...' : 'Continuar'}
        desabilitado={!aceito || enviando}
        onPress={() => (dados.papel === 'idoso' ? router.push('/consentimento-saude') : concluir(false))}
      />
      <OutraConta />
    </Tela>
  );
}

const styles = StyleSheet.create({
  caixa: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.medio,
    minHeight: ALVO_MINIMO,
    padding: espaco.medio,
    borderWidth: 2,
    borderColor: cores.primaria,
    borderRadius: raio,
    backgroundColor: cores.superficie,
  },
  marca: { color: cores.primaria },
  rotulo: { flex: 1 },
});
