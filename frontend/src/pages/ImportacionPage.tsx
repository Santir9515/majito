import { useMemo, useState } from 'react';
import type { ChangeEvent } from 'react';
import {
  importarProductos,
  type FilaImportacion,
  type ResultadoImportacion,
} from '../services/productosService';
import { leerPlanillaTango } from '../utils/leerPlanillaTango';
import { useUsuarioActual } from '../hooks/useUsuarioActual';
import Paginacion from '../components/Paginacion';

const POR_PAGINA = 15;

const formatoNumero = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 });

const RESULTADO = {
  creado: { texto: 'Nuevo', clase: 'estado--activo' },
  actualizado: { texto: 'Existente', clase: 'estado--creado' },
  error: { texto: 'Error', clase: 'estado--rechazado' },
} as const;

const PASOS = ['Elegir archivo', 'Simular', 'Confirmar'];

// Migración inicial desde la planilla de stock de Tango (RF-12, CU-20). Solo Administración.
export default function ImportacionPage() {
  const { usuario } = useUsuarioActual();

  const [claveArchivo, setClaveArchivo] = useState(0); // al cambiar, se vacía el selector de archivo
  const [nombreArchivo, setNombreArchivo] = useState('');
  const [filas, setFilas] = useState<FilaImportacion[]>([]);
  const [resultado, setResultado] = useState<ResultadoImportacion | null>(null);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [soloErrores, setSoloErrores] = useState(false);
  const [pagina, setPagina] = useState(1);

  // Paso actual: 1 elegir archivo, 2 simular, 3 confirmado.
  const paso = !filas.length ? 1 : resultado && !resultado.simulacion ? 3 : 2;

  function reiniciar() {
    setFilas([]);
    setResultado(null);
    setError(null);
    setNombreArchivo('');
    setSoloErrores(false);
    setPagina(1);
    setClaveArchivo((n) => n + 1);
  }

  async function elegirArchivo(e: ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0];
    setFilas([]);
    setResultado(null);
    setError(null);
    setSoloErrores(false);
    setPagina(1);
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
      setSoloErrores(false);
      setPagina(1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo procesar la planilla.');
    } finally {
      setProcesando(false);
    }
  }

  // Los errores primero; con el filtro, solo los errores.
  const filasResultado = useMemo(() => {
    if (!resultado) return [];
    const ordenadas = [...resultado.filas].sort(
      (a, b) => Number(b.resultado === 'error') - Number(a.resultado === 'error'),
    );
    return soloErrores ? ordenadas.filter((f) => f.resultado === 'error') : ordenadas;
  }, [resultado, soloErrores]);

  const totalPaginas = Math.max(1, Math.ceil(filasResultado.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas);
  const desde = (paginaActual - 1) * POR_PAGINA;
  const visibles = filasResultado.slice(desde, desde + POR_PAGINA);

  return (
    <div>
      <div className="encabezado-pagina">
        <div>
          <h2>Importación desde Tango</h2>
          <p className="encabezado-pagina__subtitulo">
            Carga inicial del catálogo y del stock. Se puede repetir sin duplicar stock.
          </p>
        </div>
      </div>

      <ol className="pasos">
        {PASOS.map((nombre, i) => {
          const numero = i + 1;
          const clase =
            numero < paso ? 'pasos__paso--hecho' : numero === paso ? 'pasos__paso--actual' : '';
          return (
            <li key={nombre} className={`pasos__paso ${clase}`}>
              <span className="pasos__numero">{numero < paso ? '✓' : numero}</span>
              {nombre}
            </li>
          );
        })}
      </ol>

      <section className="tarjeta">
        <h3>Planilla de Tango</h3>
        <p className="texto-ayuda">
          Excel (.xls o .xlsx) con las columnas COD_ART, DES_ART, UNIDAD y EN_STOCK. PRECIO y COSTO
          son opcionales.
        </p>

        <div className="selector-archivo">
          <label className="boton-archivo" aria-disabled={procesando}>
            <input
              key={claveArchivo}
              type="file"
              accept=".xls,.xlsx"
              className="visualmente-oculto"
              onChange={(e) => void elegirArchivo(e)}
              disabled={procesando}
            />
            Elegir archivo
          </label>
          <span className="selector-archivo__nombre">
            {nombreArchivo || 'Ningún archivo seleccionado'}
          </span>
        </div>

        {procesando && <p className="texto-ayuda">Procesando…</p>}

        {filas.length > 0 && !resultado && !procesando && (
          <div className="selector-archivo__lectura">
            <span>
              Se leyeron <strong>{filas.length}</strong> productos.
            </span>
            <button type="button" className="boton--primario" onClick={() => void procesar(true)}>
              Simular importación
            </button>
          </div>
        )}

        {error && <p className="error-campo">{error}</p>}
      </section>

      {resultado && (
        <>
          <div className={`banner ${resultado.simulacion ? 'banner--aviso' : 'banner--exito'}`}>
            <span>
              {resultado.simulacion
                ? 'Simulación: todavía no se guardó nada. Revisá el informe y confirmá.'
                : 'Importación terminada.'}
              {resultado.resumen.errores > 0 &&
                ' Las filas con error no se importan: podés corregirlas en la planilla y volver a importarla.'}
            </span>
            <span className="acciones-fila">
              {resultado.simulacion ? (
                <>
                  <button
                    type="button"
                    className="boton--primario"
                    onClick={() => void procesar(false)}
                    disabled={procesando}
                  >
                    {procesando ? 'Importando…' : 'Confirmar importación'}
                  </button>
                  <button type="button" onClick={reiniciar} disabled={procesando}>
                    Cancelar
                  </button>
                </>
              ) : (
                <button type="button" onClick={reiniciar}>
                  Importar otra planilla
                </button>
              )}
            </span>
          </div>

          <div className="resumen">
            <div className="resumen__tarjeta">
              <span className="resumen__etiqueta">Productos nuevos</span>
              <span className="resumen__valor">{resultado.resumen.creados}</span>
            </div>
            <div className="resumen__tarjeta">
              <span className="resumen__etiqueta">Existentes actualizados</span>
              <span className="resumen__valor">{resultado.resumen.actualizados}</span>
            </div>
            <div className="resumen__tarjeta">
              <span className="resumen__etiqueta">Con carga inicial de stock</span>
              <span className="resumen__valor">{resultado.resumen.conStockCargado}</span>
            </div>
            <div className="resumen__tarjeta">
              <span className="resumen__etiqueta">Filas con error</span>
              <span
                className={`resumen__valor ${resultado.resumen.errores > 0 ? 'resumen__valor--peligro' : ''}`}
              >
                {resultado.resumen.errores}
              </span>
            </div>
          </div>

          <div className="tarjeta-tabla">
            <div className="barra-filtros tarjeta-tabla__barra">
              {resultado.resumen.errores > 0 && (
                <button
                  type="button"
                  className="filtro-chip"
                  aria-pressed={soloErrores}
                  onClick={() => {
                    setSoloErrores((v) => !v);
                    setPagina(1);
                  }}
                >
                  Solo errores ({resultado.resumen.errores})
                </button>
              )}
              <span className="barra-filtros__contador">
                {filasResultado.length} {filasResultado.length === 1 ? 'fila' : 'filas'}
              </span>
            </div>

            <table>
              <thead>
                <tr>
                  <th className="columna-numero">Fila</th>
                  <th>Código</th>
                  <th>Resultado</th>
                  <th className="columna-numero">Stock cargado</th>
                  <th>Detalle</th>
                </tr>
              </thead>
              <tbody>
                {visibles.map((f) => (
                  <tr key={f.fila}>
                    {/* +1 por el encabezado, para que coincida con la fila de Excel */}
                    <td className="columna-numero">{f.fila + 1}</td>
                    <td>{f.codigo ? <code className="codigo">{f.codigo}</code> : '—'}</td>
                    <td>
                      <span className={`estado ${RESULTADO[f.resultado].clase}`}>
                        {RESULTADO[f.resultado].texto}
                      </span>
                    </td>
                    <td className="columna-numero">
                      {f.stockCargado > 0 ? formatoNumero.format(f.stockCargado) : '—'}
                    </td>
                    <td>{f.detalle ?? ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="pie-tabla">
              <span>
                Mostrando {desde + 1}–{desde + visibles.length} de {filasResultado.length}{' '}
                {filasResultado.length === 1 ? 'fila' : 'filas'}
              </span>
              <Paginacion pagina={paginaActual} totalPaginas={totalPaginas} onCambiar={setPagina} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}