// Para buscar sin distinguir mayúsculas ni tildes.
export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

// Lo que se puede escribir en un campo de importe: dígitos, un separador decimal
// (coma o punto) y hasta 2 decimales. Vacío también es válido (todavía no escribió nada).
export function entradaImporteValida(texto: string): boolean {
  return /^\d*([.,]\d{0,2})?$/.test(texto);
}