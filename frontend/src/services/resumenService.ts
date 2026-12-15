import { pedirJSON } from './api';
import type { Movimiento } from './movimientosService';

export interface PedidoDemorado {
  _id: string;
  cliente: string;
  estado: string;
  updatedAt: string;
}

export interface Resumen {
  pedidos: {
    porRevisar: number;
    listosParaFacturar: number;
    entregadosSinCerrar: number;
    rechazadosSinReemplazo: number;
    facturadosDelMes: number;
  };
  demorados: { dias: number; total: number; pedidos: PedidoDemorado[] };
  stock: {
    productosActivos: number;
    sinStock: number;
    stockBajo: number;
    sinPrecio: number;
    valorAlCosto: number;
  };
  ultimosMovimientos: Movimiento[];
}

// GET /resumen: panel de inicio de Administración.
export function obtenerResumen(usuarioId: string): Promise<Resumen> {
  return pedirJSON<Resumen>(`/resumen?usuarioId=${encodeURIComponent(usuarioId)}`);
}