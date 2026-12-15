import { Fragment, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import type { Producto, Unidad } from '../types';
import { cambiarActivoProducto, listarProductos } from '../services/productosService';
import { ajustarStock } from '../services/movimientosService';
import { useUsuarioActual } from '../hooks/useUsuarioActual';
import {
  entradaCantidadValida,
  formatearCantidad,
  leerCantidad,
  NOMBRE_UNIDAD,
  validarCantidad,
} from '../utils/unidades';
import { normalizar } from '../utils/texto';
import Paginacion from '../components/Paginacion';
import { Link } from 'react-router-dom';

const POR_PAGINA = 10;
const COLUMNAS = 9;

// Por debajo de estos valores, el stock se considera bajo. Es un umbral general por unidad:
// los productos no tienen un stock mínimo propio.
const UMBRAL_STOCK_BAJO: Record<Unidad, number> = { M2: 10, PZ: 20 };

type Situacion = 'sin-stock' | 'bajo' | 'normal';
type FiltroSituacion = '' | 'alerta' | 'sin-stock';
type TipoAjuste = 'ingreso' | 'baja';

const NOMBRE_SITUACION: Record<Situacion, string> = {
  'sin-stock': 'Sin stock',
  bajo: 'Stock bajo',
  normal: 'Normal',
};

const CLASE_SITUACION: Record<Situacion, string> = {
  'sin-stock': 'estado--rechazado',
  bajo: 'estado--pendiente',
  normal: 'estado--activo',
};

const formatoPesos = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });
const formatoNumero = new Intl.NumberFormat('es-AR');

function situacion(p: Producto): Situacion {
  if (p.stockActual <= 0) return 'sin-stock';
  return p.stockActual < UMBRAL_STOCK_BAJO[p.unidad] ? 'bajo' : 'normal';
}

function oracion(texto: string) {
  return texto.charAt(0).toUpperCase() + texto.slice(1) + '.';
}

// Panel de Administración: stock, costo, valor del inventario, ajustes de stock y
// activación de productos (RF-19, CU-16).
export default function InventarioPage() {
  const { usuario } = useUsuarioActual();

  const [productos, setProductos] = useState<Producto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState<FiltroSituacion>('');
  const [pagina, setPagina] = useState(1);

  // Ajuste de stock: un producto por vez.
  const [ajustandoId, setAjustandoId] = useState<string | null>(null);
  const [tipoAjuste, setTipoAjuste] = useState<TipoAjuste>('ingreso');
  const [cantidad, setCantidad] = useState('');
  const [motivo, setMotivo] = useState('');
  const [comprobante, setComprobante] = useState('');
    const [erroresAjuste, setErroresAjuste] = useState<{
    cantidad?: string;
    comprobante?: string;
    motivo?: string;
  }>({});
  const [errorAjuste, setErrorAjuste] = useState<string | null>(null); // errores del backend
  const [guardando, setGuardando] = useState(false);

  // Activación de productos
  const [cambiandoId, setCambiandoId] = useState<string | null>(null);
  const [errorAccion, setErrorAccion] = useState<string | null>(null);

  useEffect(() => {
    // `activo` evita actualizar el estado si la pantalla se cerró antes de que llegue la respuesta.
    let activo = true;
    // Se envía el id del usuario para que el backend incluya el precio de costo.
    listarProductos(usuario.id)
      .then((datos) => {
        if (activo) setProductos(datos);
      })
      .catch((e: Error) => {
        if (activo) setError(e.message);
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, [usuario.id]);

  const resumen = useMemo(() => {
    const conCosto = productos.filter((p) => p.precioCosto !== undefined);
    return {
      total: productos.length,
      sinStock: productos.filter((p) => situacion(p) === 'sin-stock').length,
      bajo: productos.filter((p) => situacion(p) === 'bajo').length,
      valor: conCosto.reduce((suma, p) => suma + p.stockActual * (p.precioCosto ?? 0), 0),
      sinCosto: productos.length - conCosto.length,
    };
  }, [productos]);

  const filtrados = useMemo(() => {
    const texto = normalizar(busqueda.trim());
    return productos.filter((p) => {
      const s = situacion(p);
      const pasaFiltro =
        !filtro || (filtro === 'sin-stock' ? s === 'sin-stock' : s !== 'normal');
      return pasaFiltro && (!texto || normalizar(`${p.codigo} ${p.nombre}`).includes(texto));
    });
  }, [productos, busqueda, filtro]);

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas);
  const desde = (paginaActual - 1) * POR_PAGINA;
  const visibles = filtrados.slice(desde, desde + POR_PAGINA);

  function abrirAjuste(p: Producto) {
    setAjustandoId(p._id);
    setTipoAjuste('ingreso');
    setCantidad('');
    setMotivo('');
    setComprobante('');
    setErroresAjuste({});
    setErrorAjuste(null);
  }

  async function guardarAjuste(e: FormEvent, p: Producto) {
    e.preventDefault();
    setErrorAjuste(null);

    const errores: { cantidad?: string; comprobante?: string; motivo?: string } = {};
    const valor = leerCantidad(cantidad);
    if (cantidad.trim() === '') errores.cantidad = 'Ingresá la cantidad.';
    else if (Number.isNaN(valor)) errores.cantidad = 'Ingresá un número válido (por ejemplo, 1,22).';
    else {
      const errorCantidad = validarCantidad(valor, p.unidad);
      if (errorCantidad) errores.cantidad = oracion(errorCantidad);
      if (tipoAjuste === 'ingreso' && !comprobante.trim()) {
      errores.comprobante = 'Ingresá el número de factura o remito.';
    }
      else if (tipoAjuste === 'baja' && valor > p.stockActual) {
        errores.cantidad = `No hay stock suficiente: hay ${formatearCantidad(p.stockActual, p.unidad)}.`;
      }
    }
    if (!motivo.trim()) errores.motivo = 'Ingresá el motivo del ajuste.';
    setErroresAjuste(errores);
    if (errores.cantidad || errores.comprobante || errores.motivo) return;

    setGuardando(true);
    try {
      const { stockActual } = await ajustarStock(
        p._id,
        usuario.id,
        tipoAjuste === 'ingreso' ? valor : -valor,
        motivo.trim(),
        tipoAjuste === 'ingreso' ? comprobante.trim() : undefined,
      );
      setProductos((actuales) =>
        actuales.map((x) => (x._id === p._id ? { ...x, stockActual } : x)),
      );
      setAjustandoId(null);
    } catch (err) {
      setErrorAjuste(err instanceof Error ? err.message : 'No se pudo registrar el ajuste.');
    } finally {
      setGuardando(false);
    }
  }

  async function alternarActivo(p: Producto) {
    setErrorAccion(null);
    setCambiandoId(p._id);
    try {
      const actualizado = await cambiarActivoProducto(p._id, usuario.id, !p.activo);
      setProductos((actuales) => actuales.map((x) => (x._id === p._id ? actualizado : x)));
    } catch (err) {
      setErrorAccion(err instanceof Error ? err.message : 'No se pudo actualizar el producto.');
    } finally {
      setCambiandoId(null);
    }
  }

  if (cargando) return <p>Cargando inventario…</p>;
  if (error) return <p className="error-campo">No se pudo cargar el inventario: {error}</p>;

  return (
    <div>
      <div className="encabezado-pagina">
        <div>
          <h2>Inventario</h2>
          <p className="encabezado-pagina__subtitulo">Stock actual, ajustes y valor al costo</p>
        </div>
      </div>

      <div className="resumen">
        <div className="resumen__tarjeta">
          <span className="resumen__etiqueta">Productos</span>
          <span className="resumen__valor">{formatoNumero.format(resumen.total)}</span>
        </div>
        <div className="resumen__tarjeta">
          <span className="resumen__etiqueta">Sin stock</span>
          <span className="resumen__valor resumen__valor--peligro">
            {formatoNumero.format(resumen.sinStock)}
          </span>
        </div>
        <div className="resumen__tarjeta">
          <span className="resumen__etiqueta">Stock bajo</span>
          <span className="resumen__valor resumen__valor--aviso">
            {formatoNumero.format(resumen.bajo)}
          </span>
        </div>
        <div className="resumen__tarjeta">
          <span className="resumen__etiqueta">Valor al costo</span>
          <span className="resumen__valor">{formatoPesos.format(resumen.valor)}</span>
          {resumen.sinCosto > 0 && (
            <span className="resumen__nota">
              {resumen.sinCosto} {resumen.sinCosto === 1 ? 'producto' : 'productos'} sin costo
              cargado
            </span>
          )}
        </div>
      </div>

      {errorAccion && <p className="error-campo">{errorAccion}</p>}

      <div className="tarjeta-tabla">
        <div className="barra-filtros tarjeta-tabla__barra">
          <label className="buscador">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              type="search"
              placeholder="Buscar por código o nombre…"
              aria-label="Buscar por código o nombre"
              value={busqueda}
              onChange={(e) => {
                setBusqueda(e.target.value);
                setPagina(1);
              }}
            />
          </label>

          <select
            aria-label="Filtrar por situación del stock"
            value={filtro}
            onChange={(e) => {
              setFiltro(e.target.value as FiltroSituacion);
              setPagina(1);
            }}
          >
            <option value="">Situación: Todas</option>
            <option value="alerta">Situación: Bajo o sin stock</option>
            <option value="sin-stock">Situación: Sin stock</option>
          </select>

          <span className="barra-filtros__contador">
            {filtrados.length} {filtrados.length === 1 ? 'producto' : 'productos'}
          </span>
        </div>

        {filtrados.length === 0 ? (
          <p className="tarjeta-tabla__vacia">No hay productos para mostrar.</p>
        ) : (
          <>
            <table>
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Nombre</th>
                  <th>Unidad</th>
                  <th className="columna-numero">Stock actual</th>
                  <th>Situación</th>
                  <th className="columna-numero">Costo unitario</th>
                  <th className="columna-numero">Valor al costo</th>
                  <th>Estado</th>
                  <th className="columna-acciones">Acción</th>
                </tr>
              </thead>
              <tbody>
                {visibles.map((p) => {
                  const s = situacion(p);
                  const ajustando = ajustandoId === p._id;
                  return (
                    <Fragment key={p._id}>
                      <tr className={ajustando ? 'fila--seleccionada' : undefined}>
                        <td>
                          <code className="codigo">{p.codigo}</code>
                        </td>
                        <td>{p.nombre}</td>
                        <td>
                          <span className="chip">{NOMBRE_UNIDAD[p.unidad]}</span>
                        </td>
                        <td className="columna-numero">
                          <strong>{formatearCantidad(p.stockActual, p.unidad)}</strong>
                        </td>
                        <td>
                          <span className={`estado ${CLASE_SITUACION[s]}`}>{NOMBRE_SITUACION[s]}</span>
                        </td>
                        <td className="columna-numero">
                          {p.precioCosto !== undefined ? formatoPesos.format(p.precioCosto) : '—'}
                        </td>
                        <td className="columna-numero">
                          {p.precioCosto !== undefined
                            ? formatoPesos.format(p.stockActual * p.precioCosto)
                            : '—'}
                        </td>
                        <td>
                          <span className={`estado estado--${p.activo ? 'activo' : 'inactivo'}`}>
                            {p.activo ? 'Activo' : 'Inactivo'}
                          </span>
                        </td>
                        <td className="columna-acciones">
                          <span className="acciones-fila">
                            <button
                              type="button"
                              className="boton--chico"
                              onClick={() => abrirAjuste(p)}
                              disabled={ajustandoId !== null}
                            >
                              Ajustar stock
                            </button>
                            <button
                              type="button"
                              className={`boton--chico ${p.activo ? 'boton--peligro-suave' : ''}`}
                              onClick={() => void alternarActivo(p)}
                              disabled={cambiandoId === p._id}
                            >
                              {p.activo ? 'Desactivar' : 'Activar'}
                            </button>
                          </span>
                        </td>
                      </tr>

                      {ajustando && (
                        <tr className="fila-ajuste">
                          <td colSpan={COLUMNAS}>
                            <form
                              className="ajuste-stock"
                              noValidate
                              onSubmit={(e) => void guardarAjuste(e, p)}
                            >
                              <label className="campo-bloque ajuste-stock__tipo">
                                <span className="etiqueta">Tipo</span>
                                <select
                                  value={tipoAjuste}
                                  onChange={(e) => setTipoAjuste(e.target.value as TipoAjuste)}
                                >
                                  <option value="ingreso">Ingreso de mercadería</option>
                                  <option value="baja">Baja (rotura, pérdida, recuento)</option>
                                </select>
                              </label>

                              <div className="campo-bloque">
                                <span className="etiqueta">Cantidad</span>
                                <div className="cantidad">
                                  <input
                                    aria-label="Cantidad"
                                    className={erroresAjuste.cantidad ? 'campo--error' : undefined}
                                    type="text"
                                    inputMode={p.unidad === 'M2' ? 'decimal' : 'numeric'}
                                    placeholder={p.unidad === 'M2' ? '12,96' : '20'}
                                    value={cantidad}
                                    onChange={(e) => {
                                      if (entradaCantidadValida(e.target.value, p.unidad)) {
                                        setCantidad(e.target.value);
                                        setErroresAjuste((a) => ({ ...a, cantidad: undefined }));
                                      }
                                    }}
                                  />
                                  <span className="cantidad__unidad">{NOMBRE_UNIDAD[p.unidad]}</span>
                                </div>
                                {erroresAjuste.cantidad && (
                                  <span className="error-campo">{erroresAjuste.cantidad}</span>
                                )}
                              </div>
                              {tipoAjuste === 'ingreso' && (
                              <label className="campo-bloque">
                                  <span className="etiqueta">Comprobante</span>
                                  <input
                                    className={erroresAjuste.comprobante ? 'campo--error' : undefined}
                                    placeholder="FC A 0001-00001234"
                                    value={comprobante}
                                    onChange={(e) => {
                                      setComprobante(e.target.value);
                                      setErroresAjuste((a) => ({ ...a, comprobante: undefined }));
                                    }}
                                  />
                                  {erroresAjuste.comprobante && (
                                    <span className="error-campo">{erroresAjuste.comprobante}</span>
                                  )}
                              </label>
                              )}
                              <label className="campo-bloque ajuste-stock__motivo">
                                <span className="etiqueta">Motivo</span>
                                <input
                                  className={erroresAjuste.motivo ? 'campo--error' : undefined}
                                  placeholder="Por ejemplo: compra a proveedor, rotura, recuento"
                                  value={motivo}
                                  onChange={(e) => {
                                    setMotivo(e.target.value);
                                    setErroresAjuste((a) => ({ ...a, motivo: undefined }));
                                  }}
                                />
                                {erroresAjuste.motivo && (
                                  <span className="error-campo">{erroresAjuste.motivo}</span>
                                )}
                              </label>

                              <span className="acciones-fila ajuste-stock__acciones">
                              <Link to={`/movimientos?producto=${p._id}`} className="boton-enlace">
                                Movimientos
                              </Link>
                                <button type="submit" className="boton--primario" disabled={guardando}>
                                  {guardando ? 'Guardando…' : 'Guardar ajuste'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setAjustandoId(null)}
                                  disabled={guardando}
                                >
                                  Cancelar
                                </button>
                              </span>

                              {errorAjuste && (
                                <p className="error-campo ajuste-stock__error">{errorAjuste}</p>
                              )}
                            </form>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>

            <div className="pie-tabla">
              <span>
                Mostrando {desde + 1}–{desde + visibles.length} de {filtrados.length}{' '}
                {filtrados.length === 1 ? 'producto' : 'productos'}
              </span>
              <Paginacion pagina={paginaActual} totalPaginas={totalPaginas} onCambiar={setPagina} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}