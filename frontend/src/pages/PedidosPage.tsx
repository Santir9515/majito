import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { EstadoPedido, Pedido } from '../types';
import { listarPedidos } from '../services/pedidosService';
import { ESTADOS_PEDIDO, NOMBRE_ESTADO } from '../utils/estadosPedido';
import { useUsuarioActual } from '../hooks/useUsuarioActual';
import { useActualizacionPeriodica } from '../hooks/useActualizacionPeriodica';
import NuevoPedidoForm from '../components/NuevoPedidoForm';

const POR_PAGINA = 10;

const formatoFecha = new Intl.DateTimeFormat('es-AR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

// Iniciales de la primera y la última palabra: "Prueba unidades" → "PU", "Majito numero 1" → "M1".
function iniciales(nombre: string) {
  const palabras = nombre.trim().split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return '?';
  const ultima = palabras.length > 1 ? palabras[palabras.length - 1][0] : '';
  return (palabras[0][0] + ultima).toUpperCase();
}

// Para buscar sin distinguir mayúsculas ni tildes.
function normalizar(texto: string) {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

// Hasta 5 números de página alrededor de la actual.
function rangoPaginas(actual: number, total: number) {
  const fin = Math.min(total, Math.max(actual + 2, 5));
  const inicio = Math.max(1, fin - 4);
  return Array.from({ length: fin - inicio + 1 }, (_, i) => inicio + i);
}

export default function PedidosPage() {
  const { usuario } = useUsuarioActual();
  const puedeCrear = usuario.rol === 'vendedor' || usuario.rol === 'administracion';

  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [filtro, setFiltro] = useState<EstadoPedido | ''>('');
  const [busqueda, setBusqueda] = useState('');
  const [pagina, setPagina] = useState(1);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [recarga, setRecarga] = useState(0); // al cambiar, vuelve a pedir el listado

  // Refresca el listado en segundo plano, sin mostrar "Cargando…".
  useActualizacionPeriodica(() => setRecarga((n) => n + 1));

  useEffect(() => {
    let activo = true;
    listarPedidos(filtro ? [filtro] : undefined)
      .then((datos) => {
        if (activo) {
          // Los más nuevos primero.
          setPedidos(
            [...datos].sort(
              (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
            ),
          );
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
  }, [filtro, recarga]);

  function cambiarFiltro(valor: EstadoPedido | '') {
    setFiltro(valor);
    setPagina(1);
    setCargando(true);
    setError(null);
  }

  function alCrear() {
    setMostrarForm(false);
    setRecarga((n) => n + 1);
  }

  const filtrados = useMemo(() => {
    const texto = normalizar(busqueda.trim());
    return texto ? pedidos.filter((p) => normalizar(p.cliente).includes(texto)) : pedidos;
  }, [pedidos, busqueda]);

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas);
  const desde = (paginaActual - 1) * POR_PAGINA;
  const visibles = filtrados.slice(desde, desde + POR_PAGINA);

  return (
    <div>
      <div className="encabezado-pagina">
        <div>
          <h2>Pedidos</h2>
          <p className="encabezado-pagina__subtitulo">Listado y seguimiento de pedidos</p>
        </div>
        {puedeCrear && !mostrarForm && (
          <button type="button" className="boton--primario" onClick={() => setMostrarForm(true)}>
            + Nuevo pedido
          </button>
        )}
      </div>

      {mostrarForm && (
        <NuevoPedidoForm onCreado={alCrear} onCancelar={() => setMostrarForm(false)} />
      )}

      <div className="barra-filtros">
        <label className="buscador">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            type="search"
            placeholder="Buscar cliente…"
            aria-label="Buscar cliente"
            value={busqueda}
            onChange={(e) => {
              setBusqueda(e.target.value);
              setPagina(1);
            }}
          />
        </label>

        <select
          aria-label="Filtrar por estado"
          value={filtro}
          onChange={(e) => cambiarFiltro(e.target.value as EstadoPedido | '')}
        >
          <option value="">Estado: Todos</option>
          {ESTADOS_PEDIDO.map((estado) => (
            <option key={estado} value={estado}>
              Estado: {NOMBRE_ESTADO[estado]}
            </option>
          ))}
        </select>

        {!cargando && !error && (
          <span className="barra-filtros__contador">
            {filtrados.length} {filtrados.length === 1 ? 'pedido encontrado' : 'pedidos encontrados'}
          </span>
        )}
      </div>

      {cargando && <p>Cargando pedidos…</p>}
      {error && <p className="error-campo">No se pudieron cargar los pedidos: {error}</p>}

      {!cargando && !error && (
        <div className="tarjeta-tabla">
          {filtrados.length === 0 ? (
            <p className="tarjeta-tabla__vacia">No hay pedidos para mostrar.</p>
          ) : (
            <>
              <table>
                <thead>
                  <tr>
                    <th>Cliente</th>
                    <th>Estado</th>
                    <th>Ítems</th>
                    <th>Creado</th>
                    <th className="columna-acciones">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {visibles.map((p) => (
                    <tr key={p._id}>
                      <td>
                        <span className="celda-cliente">
                          <span className="avatar" aria-hidden="true">
                            {iniciales(p.cliente)}
                          </span>
                          {p.cliente}
                        </span>
                      </td>
                      <td>
                        <span className={`estado estado--${p.estado}`}>
                          {NOMBRE_ESTADO[p.estado]}
                        </span>
                      </td>
                      <td>
                        {p.items.length} {p.items.length === 1 ? 'ítem' : 'ítems'}
                      </td>
                      <td>{formatoFecha.format(new Date(p.createdAt))}</td>
                      <td className="columna-acciones">
                        <Link to={`/pedidos/${p._id}`} className="boton-enlace">
                          Ver detalle
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="pie-tabla">
                <span>
                  Mostrando {desde + 1}–{desde + visibles.length} de {filtrados.length}{' '}
                  {filtrados.length === 1 ? 'pedido' : 'pedidos'}
                </span>
                {totalPaginas > 1 && (
                  <nav className="paginacion" aria-label="Paginación">
                    <button
                      type="button"
                      onClick={() => setPagina(paginaActual - 1)}
                      disabled={paginaActual === 1}
                    >
                      ‹ Anterior
                    </button>
                    {rangoPaginas(paginaActual, totalPaginas).map((n) => (
                      <button
                        type="button"
                        key={n}
                        onClick={() => setPagina(n)}
                        aria-current={n === paginaActual ? 'page' : undefined}
                      >
                        {n}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setPagina(paginaActual + 1)}
                      disabled={paginaActual === totalPaginas}
                    >
                      Siguiente ›
                    </button>
                  </nav>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}