import { pedirJSON } from './api';

// POST /movimientos-stock con tipo ajuste_manual: solo Administración.
// La cantidad va con signo: positiva para un ingreso, negativa para una baja.
export function ajustarStock(
  productoId: string,
  usuarioId: string,
  cantidad: number,
  motivo: string,
): Promise<{ stockActual: number }> {
  return pedirJSON<{ stockActual: number }>('/movimientos-stock', {
    method: 'POST',
    body: JSON.stringify({ productoId, tipo: 'ajuste_manual', cantidad, usuarioId, motivo }),
  });
}