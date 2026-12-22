import { useState } from 'react';
import type { Producto, Unidad } from '../types';
import { crearProducto } from '../services/productosService';
import { useUsuarioActual } from '../hooks/useUsuarioActual';
import { entradaImporteValida } from '../utils/texto';

interface Props {
  onCreado: (producto: Producto) => void;
  onCancelar: () => void;
}

interface Errores {
  codigo?: string;
  nombre?: string;
  precio?: string;
  precioCosto?: string;
  general?: string;
}

// Vacío = sin cargar; un número inválido o negativo = null.
function leerPrecio(texto: string): number | undefined | null {
  if (texto.trim() === '') return undefined;
  const numero = Number(texto.replace(',', '.'));
  return Number.isFinite(numero) && numero >= 0 ? Math.round(numero * 100) / 100 : null;
}

export default function NuevoProductoForm({ onCreado, onCancelar }: Props) {
  const { usuario } = useUsuarioActual();
  const [codigo, setCodigo] = useState('');
  const [nombre, setNombre] = useState('');
  const [unidad, setUnidad] = useState<Unidad>('M2');
  const [precio, setPrecio] = useState('');
  const [precioCosto, setPrecioCosto] = useState('');
  const [errores, setErrores] = useState<Errores>({});
  const [guardando, setGuardando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const nuevos: Errores = {};
    const precioLeido = leerPrecio(precio);
    const costoLeido = leerPrecio(precioCosto);

    if (!codigo.trim()) nuevos.codigo = 'Ingresá el código de Tango.';
    if (!nombre.trim()) nuevos.nombre = 'Ingresá el nombre del producto.';
    if (precioLeido === null) nuevos.precio = 'Tiene que ser un número mayor o igual a cero.';
    if (costoLeido === null) nuevos.precioCosto = 'Tiene que ser un número mayor o igual a cero.';

    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) return;

    setGuardando(true);
    try {
      const producto = await crearProducto(usuario.id, {
        codigo: codigo.trim(),
        nombre: nombre.trim(),
        unidad,
        precio: precioLeido ?? undefined,
        precioCosto: costoLeido ?? undefined,
      });
      onCreado(producto);
    } catch (err) {
      setErrores({ general: err instanceof Error ? err.message : 'No se pudo crear el producto.' });
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form className="tarjeta formulario" onSubmit={(e) => void enviar(e)} noValidate>
      <h3>Nuevo producto</h3>

      <div className="formulario__fila">
        <label className="campo-bloque">
          <span className="etiqueta">Código</span>
          <input
            type="text"
            placeholder="Código de Tango, por ejemplo E3030125"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            className={errores.codigo ? 'campo--error' : undefined}
          />
          {errores.codigo && <span className="error-campo">{errores.codigo}</span>}
        </label>

        <label className="campo-bloque">
          <span className="etiqueta">Unidad</span>
          <select value={unidad} onChange={(e) => setUnidad(e.target.value as Unidad)}>
            <option value="M2">Metros cuadrados (m²)</option>
            <option value="PZ">Piezas</option>
          </select>
        </label>
      </div>

      <label className="campo-bloque">
        <span className="etiqueta">Nombre</span>
        <input
          type="text"
          placeholder="Como figura en Tango"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          className={errores.nombre ? 'campo--error' : undefined}
        />
        {errores.nombre && <span className="error-campo">{errores.nombre}</span>}
      </label>

      <div className="formulario__fila">
        <label className="campo-bloque">
          <span className="etiqueta">
            Precio de lista <span className="etiqueta__opcional">(opcional)</span>
          </span>
          <input
            type="text"
            inputMode="decimal"
            placeholder="0,00"
            value={precio}
            onChange={(e) => {
              if (entradaImporteValida(e.target.value)) setPrecio(e.target.value);
            }}
            className={errores.precio ? 'campo--error' : undefined}
          />
          {errores.precio && <span className="error-campo">{errores.precio}</span>}
        </label>

        <label className="campo-bloque">
          <span className="etiqueta">
            Precio de costo <span className="etiqueta__opcional">(opcional)</span>
          </span>
          <input
            type="text"
            inputMode="decimal"
            placeholder="0,00"
            value={precioCosto}
            onChange={(e) => {
              if (entradaImporteValida(e.target.value)) setPrecioCosto(e.target.value);
            }}
            className={errores.precioCosto ? 'campo--error' : undefined}
          />
          {errores.precioCosto && <span className="error-campo">{errores.precioCosto}</span>}
        </label>
      </div>

      <p className="texto-ayuda">
        El producto se crea con stock 0. El stock se carga después desde el Inventario, con un
        ingreso de mercadería y su comprobante.
      </p>

      {errores.general && <p className="error-campo">{errores.general}</p>}

      <div className="formulario__acciones">
        <button type="submit" className="boton--primario" disabled={guardando}>
          {guardando ? 'Creando…' : 'Crear producto'}
        </button>
        <button type="button" onClick={onCancelar} disabled={guardando}>
          Cancelar
        </button>
      </div>
    </form>
  );
}