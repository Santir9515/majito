import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Producto } from '../types';
import { listarProductos } from '../services/productosService';
import {
  listarMovimientos,
  type Movimiento,
  type ResultadoMovimientos,
  type TipoMovimiento,
} from '../services/movimientosService';
import { useUsuarioActual } from '../hooks/useUsuarioActual';
import { formatearCantidad } from '../utils/unidades';
import Paginacion from '../components/Paginacion';

const POR_PAGINA = 20;

const formatoFecha = new Intl.DateTimeFormat('es-AR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

const TIPOS: { valor: TipoMovimiento; texto: string }[] = [
  { valor: 'migracion_inicial', texto: 'Carga inicial' },
  { valor: 'ajuste_manual', texto: 'Ajuste manual (ingresos y bajas)' },
  { valor: 'descuento_facturacion', texto: 'Facturación' },
  { valor: 'reintegro_anulacion', texto: 'Anulación' },
];

// Etiqueta de cada movimiento: los ajustes se distinguen en ingreso o baja según el signo.
function etiqueta(m: Movimiento): { texto: string; clase: string } {
  switch (m.tipo) {
    case 'migracion_inicial':
      return { texto: 'Carga inicial', clase: 'estado--creado' };
    case 'ajuste_manual':
      return m.cantidad > 0
        ? { texto: 'Ingreso', clase: 'estado--activo' }
        : { texto: 'Baja', clase: 'estado--en_preparacion' };
    case 'descuento_facturacion':
      return { texto: 'Facturación', clase: 'estado--en_revision' };
    case 'reintegro_anulacion':
      return { texto: 'Anulación', clase: 'estado--anulado' };
  }
}

// Fecha del selector (AAAA-MM-DD) al inicio o al final de ese día, en hora local.
function inicioDelDia(fecha: string) {
  return fecha ? new Date(`${fecha}T00:00:00`).toISOString() : undefined;
}

function finDelDia(fecha: string) {
  return fecha ? new Date(`${fecha}T23:59:59.999`).toISOString() : undefined;
}

// Trazabilidad del stock: todos los movimientos, con filtros (RF-14, CU-15). Solo Administración.
export default function MovimientosPage() {
  const { usuario } = useUsuarioActual();
  const [parametros, setParametros] = useSearchParams();
  const productoId = parametros.get('producto') ?? '';

  const [productos, setProductos] = useState<Producto[]>([]);
  const [tipo, setTipo] = useState<TipoMovimiento | ''>('');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [pagina, setPagina] = useState(1);

  const [datos, setDatos] = useState<ResultadoMovimientos | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;
    listarProductos()
      .then((lista) => {
        if (activo) setProductos([...lista].sort((a, b) => a.codigo.localeCompare(b.codigo)));
      })
      .catch(() => {
        // Sin la lista de productos, el filtro queda vacío pero el listado funciona igual.
      });
    return () => {
      activo = false;
    };
  }, []);

  useEffect(() => {
    let activo = true;
    listarMovimientos({
      usuarioId: usuario.id,
      productoId: productoId || undefined,
      tipo: tipo || undefined,
      desde: inicioDelDia(desde),
      hasta: finDelDia(hasta),
      pagina,
      porPagina: POR_PAGINA,
    })
      .then((resultado) => {
        if (activo) {
          setDatos(resultado);
          setError(null);
        }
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
  }, [usuario.id, productoId, tipo, desde, hasta, pagina]);

  // Cualquier cambio de filtro vuelve a la primera página.
  function cambiarFiltro(aplicar: () => void) {
    aplicar();
    setPagina(1);
    setCargando(true);
  }

  const hayFiltros = Boolean(productoId || tipo || desde || hasta);
  const totalPaginas = datos ? Math.max(1, Math.ceil(datos.total / datos.porPagina)) : 1;
  const desdeFila = datos ? (datos.pagina - 1) * datos.porPagina : 0;

  return (
    <div>
      <div className="encabezado-pagina">
        <div>
          <h2>Movimientos de stock</h2>
          <p className="encabezado-pagina__subtitulo">
            Cargas iniciales, ingresos, bajas, facturaciones y anulaciones
          </p>
        </div>
      </div>

      <div className="tarjeta-tabla">
        <div className="barra-filtros tarjeta-tabla__barra">
          <select
            aria-label="Filtrar por producto"
            value={productoId}
            onChange={(e) =>
              cambiarFiltro(() =>
                setParametros(e.target.value ? { producto: e.target.value } : {}),
              )
            }
          >
            <option value="">Producto: Todos</option>
            {productos.map((p) => (
              <option key={p._id} value={p._id}>
                {p.codigo} — {p.nombre}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por tipo"
            value={tipo}
            onChange={(e) => cambiarFiltro(() => setTipo(e.target.value as TipoMovimiento | ''))}
          >
            <option value="">Tipo: Todos</option>
            {TIPOS.map((t) => (
              <option key={t.valor} value={t.valor}>
                Tipo: {t.texto}
              </option>
            ))}
          </select>

          <label className="filtro-fecha">
            Desde
            <input
              type="date"
              value={desde}
              max={hasta || undefined}
              onChange={(e) => cambiarFiltro(() => setDesde(e.target.value))}
            />
          </label>

          <label className="filtro-fecha">
            Hasta
            <input
              type="date"
              value={hasta}
              min={desde || undefined}
              onChange={(e) => cambiarFiltro(() => setHasta(e.target.value))}
            />
          </label>

          {hayFiltros && (
            <button
              type="button"
              className="boton--chico"
              onClick={() =>
                cambiarFiltro(() => {
                  setParametros({});
                  setTipo('');
                  setDesde('');
                  setHasta('');
                })
              }
            >
              Limpiar filtros
            </button>
          )}

          {datos && (
            <span className="barra-filtros__contador">
              {datos.total} {datos.total === 1 ? 'movimiento' : 'movimientos'}
            </span>
          )}
        </div>

        {cargando && !datos && <p className="tarjeta-tabla__vacia">Cargando movimientos…</p>}
        {error && <p className="tarjeta-tabla__vacia error-campo">No se pudieron cargar los movimientos: {error}</p>}

        {datos && datos.movimientos.length === 0 && (
          <p className="tarjeta-tabla__vacia">No hay movimientos para estos filtros.</p>
        )}

        {datos && datos.movimientos.length > 0 && (
          <>
            <table>
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Producto</th>
                  <th>Tipo</th>
                  <th className="columna-numero">Cantidad</th>
                  <th>Usuario</th>
                  <th>Comprobante</th>
                  <th>Motivo o pedido</th>
                </tr>
              </thead>
              <tbody>
                {datos.movimientos.map((m) => {
                  const { texto, clase } = etiqueta(m);
                  const unidad = m.productoId?.unidad ?? 'PZ';
                  return (
                    <tr key={m._id}>
                     <td className="sin-corte">{formatoFecha.format(new Date(m.fecha))}</td>
                      <td>
                        {m.productoId ? (
                          <span className="celda-producto">
                            <code className="codigo">{m.productoId.codigo}</code>
                            {m.productoId.nombre}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        <span className={`estado ${clase}`}>{texto}</span>
                      </td>
                      <td
                        className={`columna-numero sin-corte ${m.cantidad > 0 ? 'cantidad-mov--positiva' : 'cantidad-mov--negativa'}`}
                      >
                        {m.cantidad > 0 ? '+' : '−'}
                        {formatearCantidad(Math.abs(m.cantidad), unidad)}
                      </td>
                      <td className="sin-corte">{m.usuarioId?.nombre ?? '—'}</td>
                      <td className="sin-corte">{m.comprobante ?? '—'}</td>
                      <td>
                        {m.ticketId ? (
                          <Link to={`/pedidos/${m.ticketId}`}>Ver pedido</Link>
                        ) : (
                          (m.motivo ?? '—')
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div className="pie-tabla">
              <span>
                Mostrando {desdeFila + 1}–{desdeFila + datos.movimientos.length} de {datos.total}{' '}
                {datos.total === 1 ? 'movimiento' : 'movimientos'}
              </span>
              <Paginacion pagina={datos.pagina} totalPaginas={totalPaginas} onCambiar={setPagina} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}