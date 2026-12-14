import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Pedido, Producto } from '../types';
import { listarProductos } from '../services/productosService';
import { crearReemplazo } from '../services/pedidosService';
import { useUsuarioActual } from '../hooks/useUsuarioActual';
import { puedeCrearReemplazo } from '../utils/accionesPedido';
import { entradaCantidadValida, formatearCantidad, leerCantidad, NOMBRE_UNIDAD } from '../utils/unidades';
import {
  hayErrores,
  validarRenglones,
  type ErroresRenglon,
  type RenglonEdicion,
} from '../utils/validarRenglones';

interface Props {
  pedido: Pedido; // el pedido rechazado
}

export default function ReemplazoPedido({ pedido }: Props) {
  const { usuario } = useUsuarioActual();
  const navigate = useNavigate();

  const [abierto, setAbierto] = useState(false);
  const [productos, setProductos] = useState<Producto[]>([]);
  // Arranca con los ítems del pedido rechazado, para que se puedan ajustar.
  const [renglones, setRenglones] = useState<RenglonEdicion[]>(
    pedido.items.map((i) => ({ productoId: i.productoId, cantidad: String(i.cantidad) })),
  );
  const [notas, setNotas] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null); // errores generales y del backend
  const [erroresRenglones, setErroresRenglones] = useState<ErroresRenglon[]>([]);

  useEffect(() => {
    if (!abierto) return;
    let activo = true;
    listarProductos()
      .then((datos) => {
        if (activo) setProductos(datos.filter((p) => p.activo));
      })
      .catch((e: Error) => {
        if (activo) setError(e.message);
      });
    return () => {
      activo = false;
    };
  }, [abierto]);

  if (!puedeCrearReemplazo(pedido, usuario.rol)) return null;

  // Al editar un renglón se borran sus mensajes de error.
  function cambiarRenglon(indice: number, cambio: Partial<RenglonEdicion>) {
    setRenglones((actuales) => actuales.map((r, i) => (i === indice ? { ...r, ...cambio } : r)));
    setErroresRenglones((actuales) => actuales.map((e, i) => (i === indice ? {} : e)));
  }

  function quitarRenglon(indice: number) {
    setRenglones((actuales) => actuales.filter((_, i) => i !== indice));
    setErroresRenglones((actuales) => actuales.filter((_, i) => i !== indice));
  }

  // Unidad del producto: del catálogo si ya se cargó, o la guardada en el pedido rechazado.
  function unidadDe(productoId: string) {
    return (
      productos.find((p) => p._id === productoId)?.unidad ??
      pedido.items.find((i) => i.productoId === productoId)?.productoUnidad ??
      'PZ'
    );
  }

  // Aviso informativo: el stock no se reserva ni se controla hasta facturar (RF-15).
  function avisoStock(productoId: string): string | null {
    const producto = productos.find((p) => p._id === productoId);
    if (!producto) return null;
    const cantidadPedida = renglones
      .filter((r) => r.productoId === productoId)
      .reduce((total, r) => total + (leerCantidad(r.cantidad) || 0), 0);
    if (cantidadPedida <= producto.stockActual) return null;
    return `Supera el stock disponible (${formatearCantidad(producto.stockActual, producto.unidad)}): se va a poder facturar solo si se repone.`;
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (renglones.length === 0) {
      setError('El reemplazo necesita al menos un ítem.');
      return;
    }
    const nuevosErrores = validarRenglones(renglones, unidadDe);
    setErroresRenglones(nuevosErrores);
    if (hayErrores(nuevosErrores)) return;

    setGuardando(true);
    try {
      const nuevo = await crearReemplazo(pedido._id, {
        creadoPor: usuario.id,
        items: renglones.map((r) => ({ productoId: r.productoId, cantidad: leerCantidad(r.cantidad) })),
        notas: notas.trim() || undefined,
      });
      navigate(`/pedidos/${nuevo._id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear el reemplazo.');
    } finally {
      setGuardando(false);
    }
  }

  if (!abierto) {
    return (
      <p>
        <button type="button" className="boton--primario" onClick={() => setAbierto(true)}>
          Crear pedido de reemplazo
        </button>
      </p>
    );
  }

    return (
    <form onSubmit={enviar} noValidate className="formulario">
      <h3>Pedido de reemplazo</h3>

      <div className="items">
        <div className="items__encabezado" aria-hidden="true">
          <span>Producto</span>
          <span>Cantidad</span>
          <span />
        </div>

        {renglones.map((r, i) => {
          const errores = erroresRenglones[i] ?? {};
          const unidad = unidadDe(r.productoId);
          const aviso = avisoStock(r.productoId);
          return (
            <div className="item" key={i}>
              <div className="item__producto">
                <select
                  aria-label="Producto"
                  className={errores.producto ? 'campo--error' : undefined}
                  value={r.productoId}
                  onChange={(e) => cambiarRenglon(i, { productoId: e.target.value })}
                >
                  <option value="">Elegí un producto…</option>
                  {productos.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.codigo} — {p.nombre} (stock: {formatearCantidad(p.stockActual, p.unidad)})
                    </option>
                  ))}
                </select>
                {errores.producto && <span className="error-campo">{errores.producto}</span>}
              </div>

              <div>
                <div className="cantidad">
                  <input
                    aria-label="Cantidad"
                    className={errores.cantidad ? 'campo--error' : undefined}
                    type="text"
                    inputMode={unidad === 'M2' ? 'decimal' : 'numeric'}
                    placeholder={unidad === 'M2' ? '1,22' : '20'}
                    value={r.cantidad}
                    onChange={(e) => {
                      if (entradaCantidadValida(e.target.value, unidad)) {
                        cambiarRenglon(i, { cantidad: e.target.value });
                      }
                    }}
                  />
                  <span className="cantidad__unidad">
                    {r.productoId ? NOMBRE_UNIDAD[unidad] : '—'}
                  </span>
                </div>
                {errores.cantidad && <span className="error-campo">{errores.cantidad}</span>}
              </div>

              <button
                type="button"
                className="item__quitar"
                onClick={() => quitarRenglon(i)}
                aria-label="Quitar ítem"
                title="Quitar ítem"
              >
                ×
              </button>

              {aviso && <span className="aviso item__aviso">{aviso}</span>}
            </div>
          );
        })}

        <button
          type="button"
          className="boton--agregar"
          onClick={() => setRenglones((a) => [...a, { productoId: '', cantidad: '1' }])}
        >
          + Agregar ítem
        </button>
      </div>

      <label className="campo-bloque">
        <span className="etiqueta">
          Notas <span className="etiqueta__opcional">(opcional)</span>
        </span>
        <textarea rows={2} value={notas} onChange={(e) => setNotas(e.target.value)} />
      </label>

      {error && <p className="error-campo">{error}</p>}

      <div className="formulario__acciones">
        <button type="submit" className="boton--primario" disabled={guardando}>
          {guardando ? 'Guardando…' : 'Crear reemplazo'}
        </button>
        <button type="button" onClick={() => setAbierto(false)} disabled={guardando}>
          Cancelar
        </button>
      </div>
    </form>
  );
}