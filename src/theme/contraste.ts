function luminancia(hex: string): number {
  const valor = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => {
    const canal = parseInt(valor.slice(i, i + 2), 16) / 255;
    return canal <= 0.03928 ? canal / 12.92 : Math.pow((canal + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Razão de contraste WCAG entre duas cores hexadecimais de 6 dígitos (de 1 a 21). */
export function razaoDeContraste(corA: string, corB: string): number {
  const [maisClara, maisEscura] = [luminancia(corA), luminancia(corB)].sort((a, b) => b - a);
  return (maisClara + 0.05) / (maisEscura + 0.05);
}
