import type { FilaImportacion } from '../services/productosService';

// Columnas de la exportación de stock de Tango. PRECIO y COSTO son opcionales.
const OBLIGATORIAS = ['COD_ART', 'DES_ART', 'UNIDAD', 'EN_STOCK'];

// Excel suele traer los números ya como números. Si vienen como texto con coma decimal
// ("1.234,56"), se convierten; si no se pueden convertir, se mandan igual y el backend informa el error.
function aNumero(valor: unknown): unknown {
  if (valor === '' || valor === null || valor === undefined) return undefined;
  if (typeof valor !== 'string') return valor;
  const texto = valor.trim();
  const normalizado = texto.includes(',') ? texto.replace(/\./g, '').replace(',', '.') : texto;
  const numero = Number(normalizado);
  return Number.isFinite(numero) ? numero : valor;
}

export async function leerPlanillaTango(
  archivo: File,
): Promise<{ filas: FilaImportacion[]; depositos: string[] }> {
  // La librería se carga recién acá, para no hacer más pesada la aplicación.
  const XLSX = await import('xlsx');
  const libro = XLSX.read(await archivo.arrayBuffer());
  const hoja = libro.Sheets[libro.SheetNames[0]];
  const matriz = XLSX.utils.sheet_to_json<unknown[]>(hoja, {
    header: 1,
    defval: '',
    blankrows: false,
  });

  const [encabezado = [], ...datos] = matriz;
  const indices = new Map(encabezado.map((h, i) => [String(h).trim().toUpperCase(), i]));

  const faltan = OBLIGATORIAS.filter((columna) => !indices.has(columna));
  if (faltan.length > 0) {
    throw new Error(
      `A la planilla le faltan columnas: ${faltan.join(', ')}. La primera fila tiene que tener los encabezados.`,
    );
  }

  const valor = (fila: unknown[], columna: string) => {
    const indice = indices.get(columna);
    return indice === undefined ? undefined : fila[indice];
  };

  const conDatos = datos.filter((fila) => fila.some((celda) => String(celda).trim() !== ''));
  if (conDatos.length === 0) throw new Error('La planilla no tiene productos.');

  const filas = conDatos.map((fila) => ({
    codigo: valor(fila, 'COD_ART'),
    nombre: valor(fila, 'DES_ART'),
    unidad: valor(fila, 'UNIDAD'),
    stock: aNumero(valor(fila, 'EN_STOCK')),
    precio: aNumero(valor(fila, 'PRECIO')),
    precioCosto: aNumero(valor(fila, 'COSTO')),
  }));

  const depositos = indices.has('COD_DEP')
    ? [...new Set(conDatos.map((fila) => String(valor(fila, 'COD_DEP')).trim()).filter(Boolean))]
    : [];

  return { filas, depositos };
}