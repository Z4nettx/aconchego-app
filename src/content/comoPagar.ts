// RN-74: guia genérico, sem marca nem tela de banco nenhum (RN-25). Revisar a cada semestre.

export const PASSOS_COMO_PAGAR: { titulo: string; texto: string }[] = [
  {
    titulo: 'Ache a conta',
    texto:
      'Ela chega no papel, pelo e-mail ou dentro do aplicativo da empresa (da luz, da água, do cartão). Veja o valor e o dia do vencimento.',
  },
  {
    titulo: 'Pegue o código para pagar',
    texto:
      'No site ou no aplicativo da empresa, procure "segunda via" ou "pagar fatura". Ali aparece o número do boleto ou o Pix copia e cola. Toque em "Copiar".',
  },
  {
    titulo: 'Abra o aplicativo do seu banco',
    texto: 'Entre com a sua senha, como você já faz. Escolha "Pix" ou "Pagar boleto".',
  },
  {
    titulo: 'Cole o código',
    texto:
      'Toque no campo do código, segure o dedo e escolha "Colar". Se a conta estiver salva aqui no Aconchego, use o botão "Copiar código" dela antes.',
  },
  {
    titulo: 'Confira antes de confirmar',
    texto:
      'Veja se o nome de quem recebe é a empresa da conta e se o valor está certo. Se algo estiver estranho, não pague e peça ajuda.',
  },
  {
    titulo: 'Marque como paga',
    texto: 'Volte ao Aconchego, abra a conta e toque em "Marcar como paga".',
  },
];

/** RN-26: todo guia termina com este aviso. */
export const AVISO_GOLPE =
  'Nenhum banco liga pedindo senha ou código. Na dúvida, desligue e fale com quem cuida de você.';
