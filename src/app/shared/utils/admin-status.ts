/**
 * Cor do selo (.admin-badge--*) para cada status de pedido do painel.
 * Fonte única: usada no Painel, em Pedidos e nas próximas telas.
 *   pago / enviado / entregue -> verde   | pendente -> rosa
 *   cancelado -> vermelho                | desconhecido -> azul
 */
export function statusBadgeClass(status: string | null | undefined): string {
  const classes: Record<string, string> = {
    pago: 'admin-badge--success',
    enviado: 'admin-badge--success',
    entregue: 'admin-badge--success',
    pendente: 'admin-badge--pending',
    cancelado: 'admin-badge--danger'
  };
  return classes[(status || '').toLowerCase()] || 'admin-badge--info';
}
