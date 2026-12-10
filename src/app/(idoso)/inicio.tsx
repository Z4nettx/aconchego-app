import { router, type Href } from 'expo-router';
import {
  HeartHandshake,
  MessageCircleQuestion,
  Pill,
  Settings,
  Wallet,
  type LucideIcon,
} from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { BotaoIcone } from '@/components/BotaoIcone';
import { CartaoToque } from '@/components/CartaoToque';
import { IconeRedondo } from '@/components/IconeRedondo';
import { Selo } from '@/components/Selo';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { useSessao } from '@/features/sessao/SessaoProvider';
import { hojeIso, porExtenso } from '@/lib/datas';
import { espaco, modulos, type Modulo } from '@/theme/tokens';

type Cartao = { titulo: string; descricao: string; modulo: Modulo; Icone: LucideIcon; rota?: Href };

// RN-67: quatro cartões em grade 2x2, nesta ordem. Sem rota, o cartão está "Em breve".
const MODULOS: Cartao[] = [
  { titulo: 'Remédios', descricao: 'Hoje e consultas', modulo: 'remedios', Icone: Pill, rota: '/remedios' },
  { titulo: 'Contas', descricao: 'O que vence logo', modulo: 'contas', Icone: Wallet, rota: '/contas' },
  { titulo: 'Cuidador', descricao: 'Conversas e vínculos', modulo: 'cuidador', Icone: HeartHandshake, rota: '/cuidador' },
  { titulo: 'Dúvidas', descricao: 'Celular, Pix e golpes', modulo: 'duvidas', Icone: MessageCircleQuestion },
];

export default function Inicio() {
  const { perfil } = useSessao();
  const primeiroNome = perfil?.nome.trim().split(/\s+/)[0];

  return (
    <Tela
      titulo={primeiroNome ? `Olá, ${primeiroNome}` : 'Olá'}
      subtitulo={`Hoje é ${porExtenso(hojeIso())}.`}
      direita={<BotaoIcone Icone={Settings} rotulo="Configurações" onPress={() => router.push('/configuracoes')} />}
    >
      <View style={styles.grade}>
        {MODULOS.map((m) => {
          const emBreve = !m.rota;
          const { cor, fundo } = modulos[m.modulo];
          return (
            <CartaoToque
              key={m.titulo}
              rotulo={`${m.titulo}. ${m.descricao}.${emBreve ? ' Em breve.' : ''}`}
              onPress={m.rota ? () => router.push(m.rota as Href) : undefined}
              style={styles.cartao}
            >
              <IconeRedondo Icone={m.Icone} cor={cor} fundo={fundo} tamanho={60} />
              <Texto
                variante="destaque"
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
                style={{ color: cor, fontWeight: '800' }}
              >
                {m.titulo}
              </Texto>
              <Texto variante="pequeno" suave>
                {m.descricao}
              </Texto>
              {emBreve ? <Selo texto="Em breve" cor={cor} /> : null}
            </CartaoToque>
          );
        })}
      </View>
    </Tela>
  );
}

const styles = StyleSheet.create({
  grade: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.medio },
  // Duas colunas: metade menos meio vão. Com letra grande, o cartão cresce em altura.
  cartao: { width: '47.5%', flexGrow: 1, minHeight: 170, gap: espaco.pequeno, paddingVertical: espaco.grande },
});
