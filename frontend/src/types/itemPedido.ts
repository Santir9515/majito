import type { Unidad } from './producto';

export interface ItemPedido {
  productoId: string;
  productoNombre: string;
  productoCodigo: string;
  productoUnidad?: Unidad; // los pedidos anteriores a las unidades no lo tienen
  cantidad: number;
}