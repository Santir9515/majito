export interface Producto {
  _id: string;
  codigo: string;
  nombre: string;
  categoria?: string;
  precio?: number; // precio de lista
  precioCosto?: number; // precio de costo: el backend solo lo envía a Administración
  stockActual: number;
  activo: boolean;
}

// Unidad en la que se mide el stock y se piden los productos (viene de Tango).
export type Unidad = 'M2' | 'PZ';

export interface Producto {
  _id: string;
  codigo: string;
  nombre: string;
  categoria?: string;
  unidad: Unidad;
  precio?: number; // precio de lista, por unidad
  precioCosto?: number; // precio de costo: el backend solo lo envía a Administración
  stockActual: number;
  activo: boolean;
}