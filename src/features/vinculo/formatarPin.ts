/** "123456" vira "123 456", para ler em voz alta pelo telefone. */
export const formatarPin = (pin: string) => `${pin.slice(0, 3)} ${pin.slice(3)}`;
