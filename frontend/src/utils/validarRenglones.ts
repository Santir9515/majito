import type { Unidad } from '../types';
import { leerCantidad, validarCantidad } from './unidades';

// Renglón de un formulario de pedido: la cantidad se guarda como texto mientras se edita.
export interface RenglonEdicion {
  productoId: string;
  cantidad: string;
}

export interface ErroresRenglon {
  producto?: string;
  cantidad?: string;
}

function oracion(texto: string) {
  return texto.charAt(0).toUpperCase() + texto.slice(1) + '.';
}

// Valida cada renglón y devuelve los errores por campo (un objeto vacío si el renglón está bien).
export function validarRenglones(
  renglones: RenglonEdicion[],
  unidadDe: (productoId: string) => Unidad,
): ErroresRenglon[] {
  return renglones.map((r) => {
    const errores: ErroresRenglon = {};
    if (!r.productoId) errores.producto = 'Elegí un producto.';
    if (r.cantidad.trim() === '') {
      errores.cantidad = 'Ingresá la cantidad.';
        } else if (r.productoId) {
      const cantidad = leerCantidad(r.cantidad);
      if (Number.isNaN(cantidad)) {
        errores.cantidad = 'Ingresá un número válido (por ejemplo, 1,22).';
      } else {
        const error = validarCantidad(cantidad, unidadDe(r.productoId));
        if (error) errores.cantidad = oracion(error);
      }
    }
    return errores;
  });
}

export function hayErrores(errores: ErroresRenglon[]): boolean {
  return errores.some((e) => e.producto || e.cantidad);
}