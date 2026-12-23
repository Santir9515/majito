import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Producto } from '../types';
import { actualizarPrecios, listarProductos } from '../services/productosService';
import { useUsuarioActual } from '../hooks/useUsuarioActual';
import { puedeVerPrecios } from '../utils/permisos';
import { NOMBRE_UNIDAD } from '../utils/unidades';
import { entradaImporteValida, normalizar } from '../utils/texto';
import Paginacion from '../components/Paginacion';
import NuevoProductoForm from '../components/NuevoProductoForm';


const POR_PAGINA = 10;

type FiltroEstado = '' | 'activo' | 'inactivo';

const formatoPesos = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });

// Margen sobre el precio de venta: (venta - costo) / venta. Null si falta alguno de los dos.
function margen(p: Producto): number | null {
  if (p.precio === undefined || p.precioCosto === undefined || p.precio === 0) return null;
  return Math.round(((p.precio - p.precioCosto) / p.precio) * 100);
}

// Convierte el texto de un campo de precio: vacío = sin cargar; si no es un número válido, null.
function leerPrecio(texto: string): number | undefined | null {
  if (texto.trim() === '') return undefined;
  const numero = Number(texto.replace(',', '.'));
  return Number.isFinite(numero) && numero >= 0 ? Math.round(numero * 100) / 100 : null;
}

export default function CatalogoPage() {
  const { usuario } = useUsuarioActual();
  const verPrecios = puedeVerPrecios(usuario.rol);
  const esAdministracion = usuario.rol === 'administracion';

  const [productos, setProductos] = useState<Producto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Búsqueda, filtros y paginación
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<FiltroEstado>('');
  const [soloSinPrecio, setSoloSinPrecio] = useState(false);
  const [pagina, setPagina] = useState(1);

  // Edición de precios (solo Administración): una fila por vez.
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [precio, setPrecio] = useState('');
  const [costo, setCosto] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [errorEdicion, setErrorEdicion] = useState<string | null>(null);
    // Alta de productos (solo Administración)
  const [mostrarForm, setMostrarForm] = useState(false);
  const [creado, setCreado] = useState<Producto | null>(null);

  function alCrear(producto: Producto) {
    setProductos((actuales) => [...actuales, producto]);
    setMostrarForm(false);
    setCreado(producto);
    // Muestra el producto recién creado en la tabla.
    setBusqueda(producto.codigo);
    setFiltroEstado('');
    setSoloSinPrecio(false);
    setPagina(1);
  }

  useEffect(() => {
    let activo = true;
    listarProductos(esAdministracion ? usuario.id : undefined)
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
  }, [esAdministracion, usuario.id]);

  const sinPrecio = useMemo(() => productos.filter((p) => p.precio === undefined).length, [productos]);

  const filtrados = useMemo(() => {
    const texto = normalizar(busqueda.trim());
    return productos.filter(
      (p) =>
        (!filtroEstado || (filtroEstado === 'activo') === p.activo) &&
        (!soloSinPrecio || p.precio === undefined) &&
        (!texto || normalizar(`${p.codigo} ${p.nombre}`).includes(texto)),
    );
  }, [productos, busqueda, filtroEstado, soloSinPrecio]);

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas);
  const desde = (paginaActual - 1) * POR_PAGINA;
  const visibles = filtrados.slice(desde, desde + POR_PAGINA);

  function empezarEdicion(p: Producto) {
    setEditandoId(p._id);
    setPrecio(p.precio !== undefined ? String(p.precio) : '');
    setCosto(p.precioCosto !== undefined ? String(p.precioCosto) : '');
    setErrorEdicion(null);
  }

  async function guardar(id: string) {
    const nuevoPrecio = leerPrecio(precio);
    const nuevoCosto = leerPrecio(costo);
    if (nuevoPrecio === null || nuevoCosto === null) {
      setErrorEdicion('Los precios tienen que ser números mayores o iguales a cero.');
      return;
    }
    if (nuevoPrecio === undefined) {
      setErrorEdicion('Ingresá el precio de venta.');
      return;
    }

    setGuardando(true);
    setErrorEdicion(null);
    try {
      const actualizado = await actualizarPrecios(id, usuario.id, {
        precio: nuevoPrecio,
        precioCosto: nuevoCosto,
      });
      setProductos((actuales) => actuales.map((p) => (p._id === id ? actualizado : p)));
      setEditandoId(null);
    } catch (err) {
      setErrorEdicion(err instanceof Error ? err.message : 'No se pudieron guardar los precios.');
    } finally {
      setGuardando(false);
    }
  }

  function celdaPrecio(valor?: number) {
    return valor !== undefined ? (
      <strong>{formatoPesos.format(valor)}</strong>
    ) : (
      <span className="estado estado--pendiente">Sin definir</span>
    );
  }

  if (cargando) return <p>Cargando productos…</p>;
  if (error) return <p className="error-campo">No se pudieron cargar los productos: {error}</p>;

  return (
    <div>
           <div className="encabezado-pagina">
        <div>
          <h2>Catálogo</h2>
          <p className="encabezado-pagina__subtitulo">Productos, unidades y lista de precios</p>
        </div>
        {esAdministracion && (
          <div className="acciones-fila">
            <Link to="/importacion" className="boton-enlace">
              Importar planilla
            </Link>
            {!mostrarForm && (
              <button
                type="button"
                className="boton--primario"
                onClick={() => {
                  setMostrarForm(true);
                  setCreado(null);
                }}
              >
                + Nuevo producto
              </button>
            )}
          </div>
        )}
      </div>

      {mostrarForm && (
        <NuevoProductoForm onCreado={alCrear} onCancelar={() => setMostrarForm(false)} />
      )}

      {creado && (
        <div className="banner banner--exito">
          Producto <strong>{creado.codigo}</strong> creado con stock 0.{' '}
          <Link to="/inventario">Cargá su stock desde el Inventario</Link> con un ingreso y su comprobante.
        </div>
      )}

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
            aria-label="Filtrar por estado"
            value={filtroEstado}
            onChange={(e) => {
              setFiltroEstado(e.target.value as FiltroEstado);
              setPagina(1);
            }}
          >
            <option value="">Estado: Todos</option>
            <option value="activo">Estado: Activos</option>
            <option value="inactivo">Estado: Inactivos</option>
          </select>

          {esAdministracion && sinPrecio > 0 && (
            <button
              type="button"
              className="filtro-chip"
              aria-pressed={soloSinPrecio}
              onClick={() => {
                setSoloSinPrecio((v) => !v);
                setPagina(1);
              }}
            >
              ⚠ Pendientes de precio ({sinPrecio})
            </button>
          )}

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
                  {verPrecios && <th>Precio de lista</th>}
                  {esAdministracion && <th>Precio de costo</th>}
                  {esAdministracion && <th>Margen</th>}
                  <th>Estado</th>
                  {esAdministracion && <th className="columna-acciones">Acción</th>}
                </tr>
              </thead>
              <tbody>
                {visibles.map((p) => {
                  const editando = editandoId === p._id;
                  const m = margen(p);
                  return (
                    <tr key={p._id}>
                      <td>
                        <code className="codigo">{p.codigo}</code>
                      </td>
                      <td>{p.nombre}</td>
                      <td>
                        <span className="chip">{NOMBRE_UNIDAD[p.unidad]}</span>
                      </td>
                      {verPrecios && (
                        <td>
                          {editando ? (
                            <input
                              type="text"
                              inputMode="decimal"
                              aria-label="Precio de lista"
                              value={precio}
                              onChange={(e) => {
                                if (entradaImporteValida(e.target.value)) setPrecio(e.target.value);
                              }}
                              style={{ width: '8rem' }}
                            />
                          ) : (
                            celdaPrecio(p.precio)
                          )}
                        </td>
                      )}
                      {esAdministracion && (
                        <td>
                          {editando ? (
                            <input
                              type="text"
                              inputMode="decimal"
                              aria-label="Precio de costo"
                              placeholder="Opcional"
                              value={costo}
                              onChange={(e) => {
                                if (entradaImporteValida(e.target.value)) setCosto(e.target.value);
                              }}
                              style={{ width: '8rem' }}
                            />
                          ) : p.precioCosto !== undefined ? (
                            formatoPesos.format(p.precioCosto)
                          ) : (
                            '—'
                          )}
                        </td>
                      )}
                      {esAdministracion && (
                        <td>
                          {m === null ? (
                            '—'
                          ) : (
                            <span className={`estado ${m >= 0 ? 'estado--margen' : 'estado--rechazado'}`}>
                              {m >= 0 ? '+' : ''}
                              {m}%
                            </span>
                          )}
                        </td>
                      )}
                      <td>
                        <span className={`estado estado--${p.activo ? 'activo' : 'inactivo'}`}>
                          {p.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      {esAdministracion && (
                        <td className="columna-acciones">
                          {editando ? (
                            <>
                              <div className="acciones-fila">
                                <button
                                  type="button"
                                  className="boton--primario boton--chico"
                                  onClick={() => void guardar(p._id)}
                                  disabled={guardando}
                                >
                                  {guardando ? 'Guardando…' : 'Guardar'}
                                </button>
                                <button
                                  type="button"
                                  className="boton--chico"
                                  onClick={() => setEditandoId(null)}
                                  disabled={guardando}
                                >
                                  Cancelar
                                </button>
                              </div>
                              {errorEdicion && <span className="error-campo">{errorEdicion}</span>}
                            </>
                          ) : (
                            <button
                              type="button"
                              className="boton--chico"
                              onClick={() => empezarEdicion(p)}
                              disabled={editandoId !== null}
                            >
                              Editar precios
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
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