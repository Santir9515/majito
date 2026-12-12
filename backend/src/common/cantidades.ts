import { Unidad } from '../productos/enums/unidad.enum';

// Redondea a 2 decimales para evitar los errores de las cuentas con decimales.
export function redondear2(valor: number): number {
  return Math.round(valor * 100) / 100;
}

// Devuelve el motivo por el que la cantidad no es válida para la unidad, o null si es válida.
export function validarCantidad(cantidad: number, unidad: Unidad): string | null {
  if (!Number.isFinite(cantidad) || cantidad <= 0) {
    return 'La cantidad debe ser mayor a cero';
  }
  if (unidad === Unidad.PZ && !Number.isInteger(cantidad)) {
    return 'Las piezas se manejan en cantidades enteras';
  }
  if (redondear2(cantidad) !== cantidad) {
    return 'La cantidad admite hasta 2 decimales';
  }
  return null;
}