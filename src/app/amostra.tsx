import { useState } from 'react';
import { View } from 'react-native';

import { BotaoGrande } from '@/components/BotaoGrande';
import { ConfirmarAcao } from '@/components/ConfirmarAcao';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { useTamanhoFonte } from '@/features/preferencias/TamanhoFonteContext';
import { NIVEIS_FONTE, ROTULO_POR_NIVEL } from '@/features/preferencias/tamanhoFonte';
import { espaco } from '@/theme/tokens';

// Tela de desenvolvimento para conferir os componentes nos três tamanhos de letra.
// Sai do app antes da publicação.
export default function Amostra() {
  const { nivel, definirNivel } = useTamanhoFonte();
  const [confirmando, setConfirmando] = useState(false);

  return (
    <Tela titulo="Componentes">
      <Texto variante="destaque">Tamanho da letra: {ROTULO_POR_NIVEL[nivel]}</Texto>
      <View style={{ gap: espaco.medio }}>
        {NIVEIS_FONTE.map((n) => (
          <BotaoGrande
            key={n}
            label={ROTULO_POR_NIVEL[n]}
            variante={n === nivel ? 'primario' : 'secundario'}
            onPress={() => definirNivel(n)}
          />
        ))}
      </View>

      <Texto variante="destaque">Texto de corpo</Texto>
      <Texto>
        Tome um comprimido de Losartana 50mg em jejum, todos os dias às 08:00. Este parágrafo serve
        para conferir quebra de linha e legibilidade.
      </Texto>
      <Texto suave>Texto suave, para informações de apoio.</Texto>

      <BotaoGrande label="Tomei o remédio das 08:00 e quero registrar agora" onPress={() => {}} />
      <BotaoGrande label="Excluir remédio" variante="perigo" onPress={() => setConfirmando(true)} />
      <BotaoGrande label="Botão desabilitado" onPress={() => {}} desabilitado />

      <ConfirmarAcao
        visivel={confirmando}
        titulo="Excluir a Losartana?"
        mensagem="Os lembretes deste remédio vão parar. Isso não pode ser desfeito."
        rotuloConfirmar="Sim, excluir"
        perigosa
        onConfirmar={() => setConfirmando(false)}
        onCancelar={() => setConfirmando(false)}
      />
    </Tela>
  );
}
