import type { Unidad } from '../types';

const formatoCantidad = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 });

// Nombre corto de la unidad para columnas y etiquetas.
export const NOMBRE_UNIDAD: Record<Unidad, string> = {
  M2: 'm²',
  PZ: 'piezas',
};

// "1,22 m²", "1 pieza", "20 piezas". Los pedidos viejos sin unidad se muestran como piezas.
export function formatearCantidad(cantidad: number, unidad: Unidad = 'PZ'): string {
  const texto = unidad === 'PZ' && cantidad === 1 ? 'pieza' : NOMBRE_UNIDAD[unidad];
  return `${formatoCantidad.format(cantidad)} ${texto}`;
}

// Paso del campo numérico: centésimas para m², enteros para piezas.
export function pasoCantidad(unidad: Unidad = 'PZ'): number {
  return unidad === 'M2' ? 0.01 : 1;
}

// Misma regla que el backend: m² hasta 2 decimales, piezas solo enteros.
export function validarCantidad(cantidad: number, unidad: Unidad = 'PZ'): string | null {
  if (!Number.isFinite(cantidad) || cantidad <= 0) return 'la cantidad debe ser mayor a cero';
  if (unidad === 'PZ' && !Number.isInteger(cantidad)) return 'las piezas van en cantidades enteras';
  if (Math.round(cantidad * 100) / 100 !== cantidad) return 'la cantidad admite hasta 2 decimales';
  return null;
}