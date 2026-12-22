import type { Producto, Unidad } from '../types';
import { pedirJSON } from './api';


// Conectado al backend: GET /productos y GET /productos/:id
// (en desarrollo, a través del proxy /api de Vite).

// Si se pasa el id de un usuario de Administración, el backend incluye `precioCosto`.
function conUsuario(ruta: string, usuarioId?: string): string {
  return usuarioId ? `${ruta}?usuarioId=${usuarioId}` : ruta;
}

export function listarProductos(usuarioId?: string): Promise<Producto[]> {
  return pedirJSON<Producto[]>(conUsuario('/productos', usuarioId));
}

export function obtenerProducto(id: string, usuarioId?: string): Promise<Producto> {
  return pedirJSON<Producto>(conUsuario(`/productos/${id}`, usuarioId));
}

// PATCH /productos/:id: solo Administración puede modificar precios (RF-18).
export function actualizarPrecios(
  id: string,
  usuarioId: string,
  precios: { precio?: number; precioCosto?: number },
): Promise<Producto> {
  return pedirJSON<Producto>(`/productos/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ usuarioId, ...precios }),
  });
}

// PATCH /productos/:id: activa o desactiva un producto (solo Administración).
export function cambiarActivoProducto(
  id: string,
  usuarioId: string,
  activo: boolean,
): Promise<Producto> {
  return pedirJSON<Producto>(`/productos/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ usuarioId, activo }),
  });
}


// Fila de la planilla de Tango ya leída. Los valores se mandan tal como vienen:
// el backend valida cada fila e informa el motivo de cada error.
export interface FilaImportacion {
  codigo: unknown;
  nombre: unknown;
  unidad: unknown;
  stock: unknown;
  precio?: unknown;
  precioCosto?: unknown;
}

export interface ResultadoFila {
  fila: number;
  codigo: string;
  resultado: 'creado' | 'actualizado' | 'error';
  stockCargado: number;
  detalle?: string;
}

export interface ResultadoImportacion {
  simulacion: boolean;
  resumen: {
    filas: number;
    creados: number;
    actualizados: number;
    errores: number;
    conStockCargado: number;
  };
  filas: ResultadoFila[];
}

// POST /productos/importar. Con simular = true, el backend informa qué haría sin guardar nada.
export function importarProductos(
  usuarioId: string,
  filas: FilaImportacion[],
  simular: boolean,
): Promise<ResultadoImportacion> {
  return pedirJSON<ResultadoImportacion>('/productos/importar', {
    method: 'POST',
    body: JSON.stringify({ usuarioId, simular, filas }),
  });
}

export interface NuevoProducto {
  codigo: string;
  nombre: string;
  unidad: Unidad;
  precio?: number;
  precioCosto?: number;
}

// POST /productos: alta individual (solo Administración). El producto nace con stock 0;
// el stock se carga después con un ingreso con comprobante.
export function crearProducto(usuarioId: string, datos: NuevoProducto): Promise<Producto> {
  return pedirJSON<Producto>('/productos', {
    method: 'POST',
    body: JSON.stringify({ usuarioId, ...datos }),
  });
}