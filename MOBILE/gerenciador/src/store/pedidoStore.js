let pedidoAtual = null;

export function setPedidoAtual(pedido) {
  pedidoAtual = pedido;
}

export function getPedidoAtual() {
  return pedidoAtual;
}

export function clearPedidoAtual() {
  pedidoAtual = null;
}
