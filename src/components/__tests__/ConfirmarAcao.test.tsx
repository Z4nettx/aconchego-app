import { fireEvent, render, screen } from '@testing-library/react-native';

import { ConfirmarAcao } from '@/components/ConfirmarAcao';
import { TamanhoFonteProvider } from '@/features/preferencias/TamanhoFonteContext';

async function renderizar(props: Partial<React.ComponentProps<typeof ConfirmarAcao>> = {}) {
  const aoConfirmar = jest.fn();
  const aoCancelar = jest.fn();
  const resultado = await render(
    <TamanhoFonteProvider>
      <ConfirmarAcao
        visivel
        titulo="Excluir remédio?"
        rotuloConfirmar="Sim, excluir"
        onConfirmar={aoConfirmar}
        onCancelar={aoCancelar}
        {...props}
      />
    </TamanhoFonteProvider>,
  );
  return { aoConfirmar, aoCancelar, ...resultado };
}

describe('ConfirmarAcao', () => {
  it('mostra o verbo da ação no botão de confirmar', async () => {
    await renderizar();

    expect(screen.getByRole('button', { name: 'Sim, excluir' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Não, voltar' })).toBeOnTheScreen();
  });

  it('confirmar chama onConfirmar e não onCancelar', async () => {
    const { aoConfirmar, aoCancelar } = await renderizar();

    await fireEvent.press(screen.getByRole('button', { name: 'Sim, excluir' }));

    expect(aoConfirmar).toHaveBeenCalledTimes(1);
    expect(aoCancelar).not.toHaveBeenCalled();
  });

  it('voltar chama onCancelar e não onConfirmar', async () => {
    const { aoConfirmar, aoCancelar } = await renderizar();

    await fireEvent.press(screen.getByRole('button', { name: 'Não, voltar' }));

    expect(aoCancelar).toHaveBeenCalledTimes(1);
    expect(aoConfirmar).not.toHaveBeenCalled();
  });

  it('não mostra nada quando invisível', async () => {
    await renderizar({ visivel: false });

    expect(screen.queryByText('Excluir remédio?')).not.toBeOnTheScreen();
  });
});
