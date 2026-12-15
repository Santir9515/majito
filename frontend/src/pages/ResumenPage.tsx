import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { EstadoPedido } from '../types';
import { obtenerResumen, type Resumen } from '../services/resumenService';
import { NOMBRE_ESTADO } from '../utils/estadosPedido';
import { useUsuarioActual } from '../hooks/useUsuarioActual';
import { useActualizacionPeriodica } from '../hooks/useActualizacionPeriodica';

const moneda = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });
const fechaHora = new Intl.DateTimeFormat('es-AR', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function diasDesde(fecha: string): number {
  return Math.floor((Date.now() - new Date(fecha).getTime()) / 86_400_000);
}

function cantidadConSigno(cantidad: number, unidad?: string): string {
  const signo = cantidad > 0 ? '+' : '−';
  const nombreUnidad = unidad === 'M2' ? 'm²' : 'pz';
  return `${signo}${Math.abs(cantidad).toLocaleString('es-AR')} ${nombreUnidad}`;
}

export default function ResumenPage() {
  const { usuario } = useUsuarioActual();
  const navigate = useNavigate();

  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [recarga, setRecarga] = useState(0); // al cambiar, vuelve a pedir el resumen

  // Refresca el panel en segundo plano.
  useActualizacionPeriodica(() => setRecarga((n) => n + 1));

  useEffect(() => {
    let activo = true;
    obtenerResumen(usuario.id)
      .then((datos) => {
        if (activo) {
          setResumen(datos);
          setError(null);
        }
      })
      .catch((e: Error) => {
        if (activo) setError(e.message);
      });
    return () => {
      activo = false;
    };
  }, [usuario.id, recarga]);

  const pendientes = resumen
    ? [
        { etiqueta: 'Por revisar', valor: resumen.pedidos.porRevisar, estado: 'creado', destacada: true },
        { etiqueta: 'Listos para facturar', valor: resumen.pedidos.listosParaFacturar, estado: 'listo_para_facturar', destacada: true },
        { etiqueta: 'Entregados sin cerrar', valor: resumen.pedidos.entregadosSinCerrar, estado: 'entregado', destacada: false },
        { etiqueta: 'Rechazados sin reemplazo', valor: resumen.pedidos.rechazadosSinReemplazo, estado: 'rechazado', destacada: false },
      ]
    : [];

  return (
    <div>
      <div className="encabezado-pagina">
        <div>
          <h2>Resumen</h2>
          <p className="encabezado-pagina__subtitulo">
            Hola, {usuario.nombre}. Esto es lo que está pendiente hoy.
          </p>
        </div>
      </div>

      {error && <p className="error-campo">No se pudo cargar el resumen: {error}</p>}
      {!resumen && !error && <p>Cargando resumen…</p>}

      {resumen && (
        <>
          <h3 className="panel__titulo">Para hacer</h3>
          <div className="resumen">
            {pendientes.map((t) => (
              <Link
                key={t.estado}
                to={`/pedidos?estado=${t.estado}`}
                className={`resumen__tarjeta resumen__tarjeta--accion${t.destacada ? ' resumen__tarjeta--destacada' : ''}`}
              >
                <span className="resumen__etiqueta">{t.etiqueta}</span>
                <span className="resumen__valor">{t.valor}</span>
                <span className="resumen__nota">Ver pedidos →</span>
              </Link>
            ))}
          </div>

          <div className="panel">
            <div className="tarjeta-tabla">
              <div className="tarjeta-tabla__barra tarjeta-tabla__barra--titulo">
                <strong>Demorados</strong>
                <span className="texto-ayuda">
                  {resumen.demorados.total} con más de {resumen.demorados.dias} días sin cambios
                </span>
              </div>
              {resumen.demorados.pedidos.length === 0 ? (
                <p className="tarjeta-tabla__vacia">No hay pedidos demorados.</p>
              ) : (
                <table>
                  <tbody>
                    {resumen.demorados.pedidos.map((p) => (
                      <tr key={p._id} className="fila-enlace" onClick={() => navigate(`/pedidos/${p._id}`)}>
                        <td>{p.cliente}</td>
                        <td>
                          <span className={`estado estado--${p.estado}`}>
                            {NOMBRE_ESTADO[p.estado as EstadoPedido] ?? p.estado}
                          </span>
                        </td>
                        <td className="columna-numero">{diasDesde(p.updatedAt)} días</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="tarjeta">
              <h3 className="panel__titulo">Stock</h3>
              <div className="panel__stock">
                <Link to="/inventario" className="resumen__tarjeta resumen__tarjeta--accion resumen__tarjeta--peligro">
                  <span className="resumen__etiqueta">Sin stock</span>
                  <span className="resumen__valor">{resumen.stock.sinStock}</span>
                </Link>
                <Link to="/inventario" className="resumen__tarjeta resumen__tarjeta--accion resumen__tarjeta--aviso">
                  <span className="resumen__etiqueta">Stock bajo</span>
                  <span className="resumen__valor">{resumen.stock.stockBajo}</span>
                </Link>
                <Link to="/catalogo" className="resumen__tarjeta resumen__tarjeta--accion">
                  <span className="resumen__etiqueta">Sin precio</span>
                  <span className="resumen__valor">{resumen.stock.sinPrecio}</span>
                </Link>
                <div className="resumen__tarjeta">
                  <span className="resumen__etiqueta">Productos activos</span>
                  <span className="resumen__valor">{resumen.stock.productosActivos}</span>
                </div>
              </div>
              <div className="panel__fila">
                <span className="texto-ayuda">Valor al costo</span>
                <strong>{moneda.format(resumen.stock.valorAlCosto)}</strong>
              </div>
              <div className="panel__fila">
                <span className="texto-ayuda">Facturados este mes</span>
                <strong>{resumen.pedidos.facturadosDelMes}</strong>
              </div>
            </div>
          </div>

          <div className="tarjeta-tabla">
            <div className="tarjeta-tabla__barra tarjeta-tabla__barra--titulo">
              <strong>Últimos movimientos de stock</strong>
              <Link to="/movimientos" className="boton-enlace">Ver todos →</Link>
            </div>
            {resumen.ultimosMovimientos.length === 0 ? (
              <p className="tarjeta-tabla__vacia">Todavía no hay movimientos.</p>
            ) : (
              <table>
                <tbody>
                  {resumen.ultimosMovimientos.map((m) => (
                    <tr key={m._id}>
                      <td className="sin-corte">{fechaHora.format(new Date(m.fecha))}</td>
                      <td>
                        {m.productoId ? (
                          <>
                            <span className="codigo">{m.productoId.codigo}</span> {m.productoId.nombre}
                          </>
                        ) : (
                          'Producto eliminado'
                        )}
                      </td>
                      <td className={`columna-numero ${m.cantidad > 0 ? 'cantidad-mov--positiva' : 'cantidad-mov--negativa'}`}>
                        {cantidadConSigno(m.cantidad, m.productoId?.unidad)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}