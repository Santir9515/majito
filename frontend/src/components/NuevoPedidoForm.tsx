import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { Producto } from '../types';
import { listarProductos } from '../services/productosService';
import { crearPedido } from '../services/pedidosService';
import { useUsuarioActual } from '../hooks/useUsuarioActual';
import { entradaCantidadValida, formatearCantidad, leerCantidad, NOMBRE_UNIDAD } from '../utils/unidades';
import {
  hayErrores,
  validarRenglones,
  type ErroresRenglon,
  type RenglonEdicion,
} from '../utils/validarRenglones';

interface Props {
  onCreado: () => void;
  onCancelar: () => void;
}

const RENGLON_VACIO: RenglonEdicion = { productoId: '', cantidad: '1' };

export default function NuevoPedidoForm({ onCreado, onCancelar }: Props) {
  const { usuario } = useUsuarioActual();

  const [productos, setProductos] = useState<Producto[]>([]);
  const [cliente, setCliente] = useState('');
  const [notas, setNotas] = useState('');
  const [renglones, setRenglones] = useState<RenglonEdicion[]>([RENGLON_VACIO]);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null); // errores del backend
  const [errorCliente, setErrorCliente] = useState<string | null>(null);
  const [erroresRenglones, setErroresRenglones] = useState<ErroresRenglon[]>([]);

  useEffect(() => {
    let activo = true;
    listarProductos()
      .then((datos) => {
        // Solo se pueden pedir productos activos.
        if (activo) setProductos(datos.filter((p) => p.activo));
      })
      .catch((e: Error) => {
        if (activo) setError(e.message);
      });
    return () => {
      activo = false;
    };
  }, []);

  // Al editar un renglón se borran sus mensajes de error.
  function cambiarRenglon(indice: number, cambio: Partial<RenglonEdicion>) {
    setRenglones((actuales) => actuales.map((r, i) => (i === indice ? { ...r, ...cambio } : r)));
    setErroresRenglones((actuales) => actuales.map((e, i) => (i === indice ? {} : e)));
  }

  function quitarRenglon(indice: number) {
    setRenglones((actuales) => actuales.filter((_, i) => i !== indice));
    setErroresRenglones((actuales) => actuales.filter((_, i) => i !== indice));
  }

  function unidadDe(productoId: string) {
    return productos.find((p) => p._id === productoId)?.unidad ?? 'PZ';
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

    const nuevoErrorCliente = cliente.trim() ? null : 'Ingresá el nombre del cliente.';
    const nuevosErrores = validarRenglones(renglones, unidadDe);
    setErrorCliente(nuevoErrorCliente);
    setErroresRenglones(nuevosErrores);
    if (nuevoErrorCliente || hayErrores(nuevosErrores)) return;

    setGuardando(true);
    try {
      await crearPedido({
        cliente: cliente.trim(),
        items: renglones.map((r) => ({ productoId: r.productoId, cantidad: leerCantidad(r.cantidad) })),
        notas: notas.trim() || undefined,
        creadoPor: usuario.id,
      });
      onCreado();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear el pedido.');
    } finally {
      setGuardando(false);
    }
  }

    return (
    <form onSubmit={enviar} noValidate className="formulario">
      <h3>Nuevo pedido</h3>

      <label className="campo-bloque">
        <span className="etiqueta">Cliente</span>
        <input
          className={errorCliente ? 'campo--error' : undefined}
          placeholder="Nombre o razón social"
          value={cliente}
          onChange={(e) => {
            setCliente(e.target.value);
            setErrorCliente(null);
          }}
        />
        {errorCliente && <span className="error-campo">{errorCliente}</span>}
      </label>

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

              {renglones.length > 1 ? (
                <button
                  type="button"
                  className="item__quitar"
                  onClick={() => quitarRenglon(i)}
                  aria-label="Quitar ítem"
                  title="Quitar ítem"
                >
                  ×
                </button>
              ) : (
                <span />
              )}

              {aviso && <span className="aviso item__aviso">{aviso}</span>}
            </div>
          );
        })}

        <button
          type="button"
          className="boton--agregar"
          onClick={() => setRenglones((a) => [...a, RENGLON_VACIO])}
        >
          + Agregar ítem
        </button>
      </div>

      <label className="campo-bloque">
        <span className="etiqueta">
          Notas <span className="etiqueta__opcional">(opcional)</span>
        </span>
        <textarea
          rows={2}
          placeholder="Por ejemplo: pago por adelantado"
          value={notas}
          onChange={(e) => setNotas(e.target.value)}
        />
      </label>

      {error && <p className="error-campo">{error}</p>}

      <div className="formulario__acciones">
        <button type="submit" className="boton--primario" disabled={guardando}>
          {guardando ? 'Guardando…' : 'Crear pedido'}
        </button>
        <button type="button" onClick={onCancelar} disabled={guardando}>
          Cancelar
        </button>
      </div>
    </form>
  );
}