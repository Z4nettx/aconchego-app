import * as Notifications from 'expo-notifications';
import { useState } from 'react';

import { BotaoGrande } from '@/components/BotaoGrande';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { useSessao } from '@/features/sessao/SessaoProvider';

// RN-48: sem a permissão de alarme exato o lembrete pode atrasar vários minutos.
export default function IdosoAlarmes() {
  const { recarregarPerfil } = useSessao();
  const [pedido, setPedido] = useState<'nao' | 'ligado' | 'desligado'>('nao');

  const pedir = async () => {
    try {
      const { granted } = await Notifications.requestExactAlarmPermissionsAsync();
      setPedido(granted ? 'ligado' : 'desligado');
    } catch (erro) {
      if (__DEV__) console.warn('alarmes: falha ao pedir permissão', erro);
      setPedido('desligado');
    }
  };

  return (
    <Tela titulo="Na hora certa">
      <Texto>Para o lembrete tocar na hora exata, ligue a permissão de alarmes e lembretes na próxima tela e volte.</Texto>
      {pedido === 'desligado' ? (
        <Texto accessibilityRole="alert">
          A permissão está desligada e os lembretes podem atrasar. Você pode ligar depois nas configurações do celular.
        </Texto>
      ) : null}
      {pedido === 'ligado' ? <Texto accessibilityRole="alert">Pronto, os alarmes estão ligados.</Texto> : null}
      {pedido !== 'ligado' ? <BotaoGrande label="Permitir alarmes" onPress={pedir} /> : null}
      {/* Recarregar o perfil faz a navegação ir para a área do idoso. */}
      <BotaoGrande label="Continuar" variante="secundario" onPress={() => void recarregarPerfil()} />
    </Tela>
  );
}
