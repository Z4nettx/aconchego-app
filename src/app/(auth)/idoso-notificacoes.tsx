import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { router } from 'expo-router';
import { useState } from 'react';

import { BotaoGrande } from '@/components/BotaoGrande';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';

export default function IdosoNotificacoes() {
  const [negada, setNegada] = useState(false);
  const seguir = () => router.replace('/idoso-alarmes');

  const pedir = async () => {
    try {
      // No Android 13 ou superior o pedido só aparece depois que existe um canal.
      await Notifications.setNotificationChannelAsync('lembretes', {
        name: 'Lembretes',
        importance: AndroidImportance.MAX,
      });
      const { granted } = await Notifications.requestPermissionsAsync();
      if (granted) return seguir();
    } catch (erro) {
      if (__DEV__) console.warn('notificacoes: falha ao pedir permissão', erro);
    }
    setNegada(true);
  };

  return (
    <Tela titulo="Avisos">
      <Texto>Para avisar a hora do remédio e o vencimento das contas, o Aconchego precisa enviar notificações.</Texto>
      {negada ? (
        <>
          <Texto accessibilityRole="alert">
            Os avisos estão desligados. Para ligar: Configurações do celular, Aplicativos, Aconchego, Notificações.
          </Texto>
          <BotaoGrande label="Continuar" onPress={seguir} />
        </>
      ) : (
        <>
          <BotaoGrande label="Permitir avisos" onPress={pedir} />
          <BotaoGrande label="Agora não" variante="secundario" onPress={seguir} />
        </>
      )}
    </Tela>
  );
}
