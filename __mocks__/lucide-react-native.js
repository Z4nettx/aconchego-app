// Os ícones são decorativos (o texto ao lado informa) e o pacote só vem em ESM:
// nos testes, cada ícone vira um componente vazio.
const Vazio = () => null;
module.exports = new Proxy({ __esModule: true }, { get: (alvo, nome) => (nome in alvo ? alvo[nome] : Vazio) });
