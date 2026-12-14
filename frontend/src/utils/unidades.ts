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

// Lo que se puede escribir en el campo de cantidad: piezas, solo enteros;
// m², un separador (coma o punto) y hasta 2 decimales.
export function entradaCantidadValida(texto: string, unidad: Unidad = 'PZ'): boolean {
  return unidad === 'PZ' ? /^\d*$/.test(texto) : /^\d*([.,]\d{0,2})?$/.test(texto);
}

// Convierte el texto del campo a número, aceptando coma o punto como separador decimal.
// Devuelve NaN si no es un número válido.
export function leerCantidad(texto: string): number {
  const normalizado = texto.trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(normalizado) ? Number(normalizado) : NaN;
}

// Misma regla que el backend: m² hasta 2 decimales, piezas solo enteros.
export function validarCantidad(cantidad: number, unidad: Unidad = 'PZ'): string | null {
  if (!Number.isFinite(cantidad) || cantidad <= 0) return 'la cantidad debe ser mayor a cero';
  if (unidad === 'PZ' && !Number.isInteger(cantidad)) return 'las piezas van en cantidades enteras';
  if (Math.round(cantidad * 100) / 100 !== cantidad) return 'la cantidad admite hasta 2 decimales';
  return null;
}