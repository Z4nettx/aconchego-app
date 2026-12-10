import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { BotaoGrande } from '@/components/BotaoGrande';
import { TamanhoFonteProvider } from '@/features/preferencias/TamanhoFonteContext';
import { ALVO_MINIMO } from '@/theme/tokens';

function renderizar(ui: React.ReactElement) {
  return render(<TamanhoFonteProvider>{ui}</TamanhoFonteProvider>);
}

describe('BotaoGrande', () => {
  it('é um botão acessível com o rótulo visível', async () => {
    await renderizar(<BotaoGrande label="Tomei" onPress={() => {}} />);

    expect(screen.getByRole('button', { name: 'Tomei' })).toBeOnTheScreen();
    expect(screen.getByText('Tomei')).toBeOnTheScreen();
  });

  it('tem altura mínima de 56pt (RNF-02)', async () => {
    await renderizar(<BotaoGrande label="Tomei" onPress={() => {}} />);

    const estilo = StyleSheet.flatten(screen.getByRole('button').props.style);
    expect(estilo.minHeight).toBeGreaterThanOrEqual(ALVO_MINIMO);
  });

  it('chama onPress ao tocar', async () => {
    const aoTocar = jest.fn();
    await renderizar(<BotaoGrande label="Tomei" onPress={aoTocar} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Tomei' }));

    expect(aoTocar).toHaveBeenCalledTimes(1);
  });

  it('desabilitado não dispara onPress', async () => {
    const aoTocar = jest.fn();
    await renderizar(<BotaoGrande label="Tomei" onPress={aoTocar} desabilitado />);

    await fireEvent.press(screen.getByRole('button', { name: 'Tomei' }));

    expect(aoTocar).not.toHaveBeenCalled();
  });

  it('não compila sem label', () => {
    // @ts-expect-error label é obrigatório: botão só com ícone fere o RNF-05.
    const semLabel = <BotaoGrande onPress={() => {}} />;
    expect(semLabel).toBeDefined();
  });
});
