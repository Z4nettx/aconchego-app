import { fireEvent, render, screen } from '@testing-library/react-native';

import { TamanhoFonteProvider } from '@/features/preferencias/TamanhoFonteContext';
import { ModalAceite } from '@/features/vinculo/ModalAceite';

const responder = jest.fn();
const abrir = () =>
  render(
    <TamanhoFonteProvider>
      <ModalAceite pedido={{ id: 'v1', nome: 'Maria' }} erro={null} enviando={false} aoResponder={responder} />
    </TamanhoFonteProvider>,
  );

beforeEach(() => responder.mockClear());

describe('ModalAceite', () => {
  it('pergunta pelo nome e aceita no Sim', async () => {
    await abrir();
    expect(screen.getByText('Maria quer acompanhar você. Aceitar?')).toBeTruthy();
    await fireEvent.press(screen.getByText('Sim'));
    expect(responder).toHaveBeenCalledWith('v1', true);
  });

  it('só recusa depois de confirmar', async () => {
    await abrir();
    await fireEvent.press(screen.getByText('Não'));
    expect(responder).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText('Sim, recusar'));
    expect(responder).toHaveBeenCalledWith('v1', false);
  });
});
