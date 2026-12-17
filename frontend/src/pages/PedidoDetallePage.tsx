import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { Pedido } from '../types';
import { obtenerPedido } from '../services/pedidosService';
import { NOMBRE_ESTADO } from '../utils/estadosPedido';
import AccionesPedido from '../components/AccionesPedido';
import ReemplazoPedido from '../components/ReemplazoPedido';
import { useActualizacionPeriodica } from '../hooks/useActualizacionPeriodica';
import { formatearCantidad } from '../utils/unidades';

const formatoFecha = new Intl.DateTimeFormat('es-AR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

function fecha(valor: string) {
  return formatoFecha.format(new Date(valor));
}

// El detalle trae el historial con el nombre de cada usuario; las respuestas de las
// acciones (avanzar, rechazar, anular) traen solo el id, y en ese caso no hay nombre.
function nombreDeUsuario(usuario: string | { _id: string; nombre: string } | null): string {
  return usuario && typeof usuario === 'object' ? usuario.nombre : '';
}

export default function PedidoDetallePage() {
  const { id } = useParams<{ id: string }>();
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [recarga, setRecarga] = useState(0); // al cambiar, vuelve a pedir el pedido
  useActualizacionPeriodica(() => setRecarga((n) => n + 1));

  useEffect(() => {
    if (!id) return;
    let activo = true;
    obtenerPedido(id)
      .then((dato) => {
        if (activo) {
          setPedido(dato);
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
  }, [id, recarga]);

  return (
    <div>
      <Link to="/pedidos" className="enlace-volver">
        ← Volver a Pedidos
      </Link>

      {cargando && !pedido && <p>Cargando pedido…</p>}
      {error && <p className="error-campo">No se pudo cargar el pedido: {error}</p>}

      {pedido && (
        <>
          <div className="encabezado-pagina">
            <div>
              <h2>{pedido.cliente}</h2>
              <p className="encabezado-pagina__subtitulo">
                Pedido creado el {fecha(pedido.createdAt)}
              </p>
            </div>
            <span className={`estado estado--grande estado--${pedido.estado}`}>
              {NOMBRE_ESTADO[pedido.estado]}
            </span>
          </div>

          <section className="tarjeta">
            <h3>Datos del pedido</h3>
            <dl className="datos">
              <div>
                <dt>Cliente</dt>
                <dd>{pedido.cliente}</dd>
              </div>
              <div>
                <dt>Creado</dt>
                <dd>{fecha(pedido.createdAt)}</dd>
              </div>
              <div>
                <dt>Última actualización</dt>
                <dd>{fecha(pedido.updatedAt)}</dd>
              </div>
              {pedido.ticketOrigenId && (
                <div>
                  <dt>Reemplaza al pedido</dt>
                  <dd>
                    <Link to={`/pedidos/${pedido.ticketOrigenId}`}>Ver original</Link>
                  </dd>
                </div>
              )}
              {pedido.ticketsReemplazoIds.length > 0 && (
                <div>
                  <dt>Pedidos de reemplazo</dt>
                  <dd>
                    {pedido.ticketsReemplazoIds.map((rid, i) => (
                      <span key={rid}>
                        {i > 0 && ', '}
                        <Link to={`/pedidos/${rid}`}>Reemplazo {i + 1}</Link>
                      </span>
                    ))}
                  </dd>
                </div>
              )}
              {pedido.notas && (
                <div className="datos__ancho">
                  <dt>Notas</dt>
                  <dd>{pedido.notas}</dd>
                </div>
              )}
              {pedido.motivoRechazo && (
                <div className="datos__ancho">
                  <dt>Motivo de rechazo</dt>
                  <dd>{pedido.motivoRechazo}</dd>
                </div>
              )}
              {pedido.motivoAnulacion && (
                <div className="datos__ancho">
                  <dt>Motivo de anulación</dt>
                  <dd>{pedido.motivoAnulacion}</dd>
                </div>
              )}
            </dl>
          </section>

          <AccionesPedido
            key={`acciones-${pedido._id}`}
            pedido={pedido}
            onActualizado={(actualizado) => {
              setPedido(actualizado);
              setRecarga((n) => n + 1);
            }}
          />
          <ReemplazoPedido key={`reemplazo-${pedido._id}`} pedido={pedido} />

          <h3>Ítems</h3>
          <div className="tarjeta-tabla">
            <table>
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Producto</th>
                  <th>Cantidad</th>
                </tr>
              </thead>
              <tbody>
                {pedido.items.map((item, i) => (
                  <tr key={i}>
                    <td>{item.productoCodigo}</td>
                    <td>{item.productoNombre}</td>
                    <td>{formatearCantidad(item.cantidad, item.productoUnidad)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3>Historial</h3>
          <div className="tarjeta-tabla">
            <table>
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Estado</th>
                  <th>Responsable</th>
                  <th>Motivo</th>
                </tr>
              </thead>
              <tbody>
                {pedido.historial.map((c, i) => (
                  <tr key={i}>
                    <td>{fecha(c.fecha)}</td>
                    <td>
                      <span className={`estado estado--${c.estado}`}>
                        {NOMBRE_ESTADO[c.estado]}
                      </span>
                    </td>
                    <td>{nombreDeUsuario(c.usuario) || '—'}</td>
                    <td>{c.motivo ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}