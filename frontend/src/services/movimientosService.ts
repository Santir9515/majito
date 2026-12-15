import type { Unidad } from '../types';
import { pedirJSON } from './api';

export type TipoMovimiento =
  | 'migracion_inicial'
  | 'ajuste_manual'
  | 'descuento_facturacion'
  | 'reintegro_anulacion';

// Movimiento tal como lo devuelve el listado: con los datos del producto y el nombre del usuario.
export interface Movimiento {
  _id: string;
  productoId: { _id: string; codigo: string; nombre: string; unidad?: Unidad } | null;
  tipo: TipoMovimiento;
  cantidad: number; // con signo: positiva ingresa, negativa descuenta
  usuarioId: { _id: string; nombre: string } | null;
  ticketId?: string;
  motivo?: string;
  comprobante?: string;
  fecha: string;
}

export interface ResultadoMovimientos {
  total: number;
  pagina: number;
  porPagina: number;
  movimientos: Movimiento[];
}

export interface FiltrosMovimientos {
  usuarioId: string;
  productoId?: string;
  tipo?: TipoMovimiento;
  desde?: string; // ISO
  hasta?: string; // ISO
  pagina: number;
  porPagina: number;
}

// GET /movimientos-stock: listado general con filtros y paginado (solo Administración).
export function listarMovimientos(filtros: FiltrosMovimientos): Promise<ResultadoMovimientos> {
  const consulta = new URLSearchParams();
  for (const [clave, valor] of Object.entries(filtros)) {
    if (valor !== undefined && valor !== '') consulta.set(clave, String(valor));
  }
  return pedirJSON<ResultadoMovimientos>(`/movimientos-stock?${consulta.toString()}`);
}

// POST /movimientos-stock con tipo ajuste_manual: solo Administración.
// La cantidad va con signo: positiva para un ingreso (con comprobante), negativa para una baja.
export function ajustarStock(
  productoId: string,
  usuarioId: string,
  cantidad: number,
  motivo: string,
  comprobante?: string,
): Promise<{ stockActual: number }> {
  return pedirJSON<{ stockActual: number }>('/movimientos-stock', {
    method: 'POST',
    body: JSON.stringify({
      productoId,
      tipo: 'ajuste_manual',
      cantidad,
      usuarioId,
      motivo,
      comprobante,
    }),
  });
}