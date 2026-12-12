import { useState } from 'react';
import type { ChangeEvent } from 'react';
import {
  importarProductos,
  type FilaImportacion,
  type ResultadoImportacion,
} from '../services/productosService';
import { leerPlanillaTango } from '../utils/leerPlanillaTango';
import { useUsuarioActual } from '../hooks/useUsuarioActual';

const formatoNumero = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 });

const NOMBRE_RESULTADO = {
  creado: 'Nuevo',
  actualizado: 'Existente',
  error: 'Error',
} as const;

// Migración inicial desde la planilla de stock de Tango (RF-12, CU-20). Solo Administración.
export default function ImportacionPage() {
  const { usuario } = useUsuarioActual();

  const [claveArchivo, setClaveArchivo] = useState(0); // al cambiar, se vacía el selector de archivo
  const [nombreArchivo, setNombreArchivo] = useState('');
  const [filas, setFilas] = useState<FilaImportacion[]>([]);
  const [resultado, setResultado] = useState<ResultadoImportacion | null>(null);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reiniciar() {
    setFilas([]);
    setResultado(null);
    setError(null);
    setNombreArchivo('');
    setClaveArchivo((n) => n + 1);
  }

  async function elegirArchivo(e: ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0];
    setFilas([]);
    setResultado(null);
    setError(null);
    setNombreArchivo(archivo?.name ?? '');
    if (!archivo) return;

    setProcesando(true);
    try {
      const { filas: leidas, depositos } = await leerPlanillaTango(archivo);
      if (depositos.length > 1) {
        setError(
          `La planilla tiene más de un depósito (${depositos.join(', ')}). Majito maneja uno solo.`,
        );
        return;
      }
      setFilas(leidas);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo leer el archivo.');
    } finally {
      setProcesando(false);
    }
  }

  async function procesar(simular: boolean) {
    setProcesando(true);
    setError(null);
    try {
      setResultado(await importarProductos(usuario.id, filas, simular));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo procesar la planilla.');
    } finally {
      setProcesando(false);
    }
  }

  // Los errores primero, para que se vean sin recorrer toda la tabla.
  const filasResultado = resultado
    ? [...resultado.filas].sort(
        (a, b) => Number(b.resultado === 'error') - Number(a.resultado === 'error'),
      )
    : [];

  return (
    <div>
      <h2>Importación desde Tango</h2>
      <p>
        Elegí la planilla de stock exportada de Tango (Excel). Primero se simula la importación,
        sin guardar nada; después confirmás. Se puede repetir: los productos que ya tienen carga
        inicial actualizan sus datos, pero no vuelven a cargar stock.
      </p>

      <p>
        <input
          key={claveArchivo}
          type="file"
          accept=".xls,.xlsx"
          onChange={(e) => void elegirArchivo(e)}
          disabled={procesando}
        />
      </p>

      {procesando && <p>Procesando…</p>}

      {filas.length > 0 && !resultado && !procesando && (
        <p>
          Se leyeron {filas.length} productos de {nombreArchivo}.{' '}
          <button type="button" className="boton--primario" onClick={() => void procesar(true)}>
            Simular importación
          </button>
        </p>
      )}

      {resultado && (
        <>
          <h3>
            {resultado.simulacion
              ? 'Resultado de la simulación (todavía no se guardó nada)'
              : 'Importación terminada'}
          </h3>
          <ul>
            <li>Productos nuevos: {resultado.resumen.creados}</li>
            <li>Productos existentes actualizados: {resultado.resumen.actualizados}</li>
            <li>Con carga inicial de stock: {resultado.resumen.conStockCargado}</li>
            <li>Filas con error: {resultado.resumen.errores}</li>
          </ul>

          {resultado.resumen.errores > 0 && (
            <p>
              Las filas con error no se importan. Podés corregirlas en la planilla y volver a
              importarla: lo que ya se cargó no se duplica.
            </p>
          )}

          <p>
            {resultado.simulacion ? (
              <>
                <button
                  type="button"
                  className="boton--primario"
                  onClick={() => void procesar(false)}
                  disabled={procesando}
                >
                  Confirmar importación
                </button>{' '}
                <button type="button" onClick={reiniciar} disabled={procesando}>
                  Cancelar
                </button>
              </>
            ) : (
              <button type="button" onClick={reiniciar}>
                Importar otra planilla
              </button>
            )}
          </p>

          <table>
            <thead>
              <tr>
                <th>Fila</th>
                <th>Código</th>
                <th>Resultado</th>
                <th>Stock cargado</th>
                <th>Detalle</th>
              </tr>
            </thead>
            <tbody>
              {filasResultado.map((f) => (
                <tr key={f.fila}>
                  {/* +1 por el encabezado, para que coincida con la fila de Excel */}
                  <td>{f.fila + 1}</td>
                  <td>{f.codigo || '—'}</td>
                  <td>{NOMBRE_RESULTADO[f.resultado]}</td>
                  <td>{f.stockCargado > 0 ? formatoNumero.format(f.stockCargado) : '—'}</td>
                  <td>{f.detalle ?? ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    {error && <p><strong>Error:</strong> {error}</p>}
    </div>
  );
}