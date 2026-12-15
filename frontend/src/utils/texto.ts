// Para buscar sin distinguir mayúsculas ni tildes.
export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

// Lo que se puede escribir en un campo de importe: dígitos, un separador decimal
// (coma o punto) y hasta 2 decimales. Vacío también es válido (todavía no escribió nada).
export function entradaImporteValida(texto: string): boolean {
  return /^\d*([.,]\d{0,2})?$/.test(texto);
}

// Iniciales de la primera y la última palabra: "Prueba unidades" → "PU", "Majito numero 1" → "M1".
export function iniciales(nombre: string): string {
  const palabras = nombre.trim().split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return '?';
  const ultima = palabras.length > 1 ? palabras[palabras.length - 1][0] : '';
  return (palabras[0][0] + ultima).toUpperCase();
}