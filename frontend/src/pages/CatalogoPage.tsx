import { useEffect, useState } from 'react';
import type { Producto } from '../types';
import { actualizarPrecios, listarProductos } from '../services/productosService';
import { useUsuarioActual } from '../hooks/useUsuarioActual';
import { puedeVerPrecios } from '../utils/permisos';
import { NOMBRE_UNIDAD } from '../utils/unidades';

const formatoPesos = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });

function mostrarPrecio(valor?: number) {
  return valor !== undefined ? formatoPesos.format(valor) : '—';
}

// Convierte el texto de un campo de precio: vacío = sin cargar; si no es un número válido, null.
function leerPrecio(texto: string): number | undefined | null {
  if (texto.trim() === '') return undefined;
  const numero = Number(texto);
  return Number.isFinite(numero) && numero >= 0 ? Math.round(numero * 100) / 100 : null;
}

export default function CatalogoPage() {
  const { usuario } = useUsuarioActual();
  const verPrecios = puedeVerPrecios(usuario.rol);
  const esAdministracion = usuario.rol === 'administracion';

  const [productos, setProductos] = useState<Producto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Edición de precios (solo Administración): una fila por vez.
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [precio, setPrecio] = useState('');
  const [costo, setCosto] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [errorEdicion, setErrorEdicion] = useState<string | null>(null);

  useEffect(() => {
    // `activo` evita actualizar el estado si la pantalla se cerró antes de que llegue la respuesta.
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

  if (cargando) return <p>Cargando productos…</p>;
  if (error) return <p>No se pudieron cargar los productos: {error}</p>;

  return (
    <div>
      <h2>Catálogo</h2>
      {productos.length === 0 ? (
        <p>No hay productos cargados.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Código</th>
              <th>Nombre</th>
              <th>Unidad</th>
              {verPrecios && <th>Precio de lista</th>}
              {esAdministracion && <th>Precio de costo</th>}
              <th>Estado</th>
              {esAdministracion && <th>Acción</th>}
            </tr>
          </thead>
          <tbody>
            {productos.map((p) =>
              editandoId === p._id ? (
                <tr key={p._id}>
                  <td>{p.codigo}</td>
                  <td>{p.nombre}</td>
                  <td>{NOMBRE_UNIDAD[p.unidad]}</td>
                  <td>
                    <input
                      type="number"
                      min={0}
                      step={0.01}
                      value={precio}
                      onChange={(e) => setPrecio(e.target.value)}
                      aria-label="Precio de lista"
                      style={{ width: '8rem' }}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      min={0}
                      step={0.01}
                      value={costo}
                      onChange={(e) => setCosto(e.target.value)}
                      aria-label="Precio de costo"
                      placeholder="Opcional"
                      style={{ width: '8rem' }}
                    />
                  </td>
                  <td>{p.activo ? 'Activo' : 'Inactivo'}</td>
                  <td>
                    <button
                      type="button"
                      className="boton--primario"
                      onClick={() => void guardar(p._id)}
                      disabled={guardando}
                    >
                      {guardando ? 'Guardando…' : 'Guardar'}
                    </button>{' '}
                    <button type="button" onClick={() => setEditandoId(null)} disabled={guardando}>
                      Cancelar
                    </button>
                    {errorEdicion && <div>{errorEdicion}</div>}
                  </td>
                </tr>
              ) : (
                <tr key={p._id}>
                  <td>{p.codigo}</td>
                  <td>{p.nombre}</td>
                  <td>{NOMBRE_UNIDAD[p.unidad]}</td>
                  {verPrecios && <td>{mostrarPrecio(p.precio)}</td>}
                  {esAdministracion && <td>{mostrarPrecio(p.precioCosto)}</td>}
                  <td>{p.activo ? 'Activo' : 'Inactivo'}</td>
                  {esAdministracion && (
                    <td>
                      <button
                        type="button"
                        onClick={() => empezarEdicion(p)}
                        disabled={editandoId !== null}
                      >
                        Editar precios
                      </button>
                    </td>
                  )}
                </tr>
              ),
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}