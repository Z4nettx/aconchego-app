import { router, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { BotaoGrande } from '@/components/BotaoGrande';
import { CartaoToque } from '@/components/CartaoToque';
import { Selo } from '@/components/Selo';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { useSessao } from '@/features/sessao/SessaoProvider';
import { hojeIso, porExtenso } from '@/lib/datas';
import { cores, espaco } from '@/theme/tokens';

type Modulo = { titulo: string; descricao: string; rota?: Href };

// RN-67: quatro cartões, nesta ordem. Sem rota, o cartão está "Em breve".
const MODULOS: Modulo[] = [
  { titulo: 'Remédios', descricao: 'Os remédios de hoje e o calendário de consultas.', rota: '/remedios' },
  {
    titulo: 'Contas e Faturas',
    descricao: 'O que vence logo, o calendário de pagamentos e como pagar.',
    rota: '/contas',
  },
  { titulo: 'Responsável', descricao: 'Seu número e quem acompanha você.', rota: '/responsavel' },
  { titulo: 'Dúvidas sobre tecnologia', descricao: 'Respostas simples sobre celular, Pix e golpes.' },
];

export default function Inicio() {
  const { perfil } = useSessao();
  const primeiroNome = perfil?.nome.trim().split(/\s+/)[0];
  const hoje = porExtenso(hojeIso());

  return (
    <Tela
      titulo={primeiroNome ? `Olá, ${primeiroNome}` : 'Olá'}
      subtitulo={`Hoje é ${hoje}.`}
    >
      {MODULOS.map((modulo) => {
        const emBreve = !modulo.rota;
        return (
          <CartaoToque
            key={modulo.titulo}
            rotulo={`${modulo.titulo}. ${modulo.descricao}${emBreve ? ' Em breve.' : ''}`}
            onPress={modulo.rota ? () => router.push(modulo.rota as Href) : undefined}
            destaque={!emBreve}
          >
            <View style={styles.linha}>
              <Texto variante="titulo" style={styles.titulo}>
                {modulo.titulo}
              </Texto>
              {emBreve ? null : (
                <Texto variante="titulo" style={{ color: cores.primaria }}>
                  ›
                </Texto>
              )}
            </View>
            <Texto suave={emBreve}>{modulo.descricao}</Texto>
            {emBreve ? <Selo texto="Em breve" /> : null}
          </CartaoToque>
        );
      })}

      <BotaoGrande
        label="Configurações"
        variante="secundario"
        onPress={() => router.push('/configuracoes')}
      />
    </Tela>
  );
}

const styles = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', gap: espaco.medio },
  titulo: { flex: 1 },
});
