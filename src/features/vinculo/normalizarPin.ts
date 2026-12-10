/** Aceita colar com espaços ou traços; fica só com os 6 primeiros números. */
export const normalizarPin = (texto: string) => texto.replace(/\D/g, '').slice(0, 6);
