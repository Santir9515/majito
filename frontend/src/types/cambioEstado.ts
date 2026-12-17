import type { EstadoPedido } from './estadoPedido';

export interface CambioEstado {
  estado: EstadoPedido;
  usuario: string | { _id: string; nombre: string } | null;
  fecha: string;
  motivo?: string;
}