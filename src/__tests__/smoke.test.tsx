import { render, screen } from '@testing-library/react-native';

import Inicio from '@/app/index';
import { TamanhoFonteProvider } from '@/features/preferencias/TamanhoFonteContext';

describe('tela inicial provisória', () => {
  it('mostra o nome do app', async () => {
    await render(
      <TamanhoFonteProvider>
        <Inicio />
      </TamanhoFonteProvider>,
    );

    expect(screen.getByText('Aconchego')).toBeOnTheScreen();
  });
});
