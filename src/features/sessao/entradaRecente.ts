// Quem acabou de digitar e-mail e senha não precisa digitar o PIN logo em seguida.
let recente = false;

export function marcarEntradaRecente() {
  recente = true;
}

/** Lê e apaga a marca: vale uma vez só. */
export function consumirEntradaRecente(): boolean {
  const era = recente;
  recente = false;
  return era;
}
