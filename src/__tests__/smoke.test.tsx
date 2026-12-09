import { render, screen } from '@testing-library/react-native';

import Inicio from '@/app/index';

describe('tela inicial provisória', () => {
  it('mostra o nome do app', async () => {
    await render(<Inicio />);

    expect(screen.getByText('Aconchego')).toBeOnTheScreen();
  });
});
