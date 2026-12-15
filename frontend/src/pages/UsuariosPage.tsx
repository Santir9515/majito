import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import type { Rol, Usuario } from '../types';
import { cambiarActivo, crearUsuario, listarUsuarios } from '../services/usuariosService';
import { useUsuarioActual } from '../hooks/useUsuarioActual';
import { ETIQUETA_ROL } from '../utils/permisos';
import { iniciales, normalizar } from '../utils/texto';

const ROLES = Object.keys(ETIQUETA_ROL) as Rol[];

type FiltroEstado = '' | 'activo' | 'inactivo';

interface ErroresUsuario {
  nombre?: string;
  email?: string;
  password?: string;
}

function validar(nombre: string, email: string, password: string): ErroresUsuario {
  const errores: ErroresUsuario = {};
  if (!nombre.trim()) errores.nombre = 'Ingresá el nombre.';
  if (!email.trim()) errores.email = 'Ingresá el email.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errores.email = 'El email no es válido.';
  if (password.length < 6) errores.password = 'La contraseña debe tener al menos 6 caracteres.';
  return errores;
}

// Panel de Administración: listado, alta y activación de usuarios (CU-17).
export default function UsuariosPage() {
  const { usuario: usuarioActual } = useUsuarioActual();

  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [recarga, setRecarga] = useState(0); // al cambiar, vuelve a pedir el listado
  const [procesandoId, setProcesandoId] = useState<string | null>(null);

  const [busqueda, setBusqueda] = useState('');
  const [filtroRol, setFiltroRol] = useState<Rol | ''>('');
  const [filtroEstado, setFiltroEstado] = useState<FiltroEstado>('');

  const [mostrarForm, setMostrarForm] = useState(false);
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rol, setRol] = useState<Rol>('vendedor');
  const [guardando, setGuardando] = useState(false);
  const [errores, setErrores] = useState<ErroresUsuario>({});
  const [errorForm, setErrorForm] = useState<string | null>(null); // errores del backend

  useEffect(() => {
    let activo = true;
    listarUsuarios()
      .then((datos) => {
        if (activo) {
          setUsuarios(datos);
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
  }, [recarga]);

  const filtrados = useMemo(() => {
    const texto = normalizar(busqueda.trim());
    return usuarios.filter(
      (u) =>
        (!filtroRol || u.rol === filtroRol) &&
        (!filtroEstado || (filtroEstado === 'activo') === u.activo) &&
        (!texto || normalizar(`${u.nombre} ${u.email}`).includes(texto)),
    );
  }, [usuarios, busqueda, filtroRol, filtroEstado]);

  function cerrarForm() {
    setMostrarForm(false);
    setNombre('');
    setEmail('');
    setPassword('');
    setRol('vendedor');
    setErrores({});
    setErrorForm(null);
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErrorForm(null);

    const nuevosErrores = validar(nombre, email, password);
    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) return;

    setGuardando(true);
    try {
      await crearUsuario({
        nombre: nombre.trim(),
        email: email.trim().toLowerCase(),
        password,
        rol,
      });
      cerrarForm();
      setRecarga((n) => n + 1);
    } catch (err) {
      setErrorForm(err instanceof Error ? err.message : 'No se pudo crear el usuario.');
    } finally {
      setGuardando(false);
    }
  }

  async function alternarActivo(u: Usuario) {
    setError(null);
    setProcesandoId(u._id);
    try {
      await cambiarActivo(u._id, !u.activo);
      setRecarga((n) => n + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el usuario.');
    } finally {
      setProcesandoId(null);
    }
  }

  return (
    <div>
      <div className="encabezado-pagina">
        <div>
          <h2>Usuarios</h2>
          <p className="encabezado-pagina__subtitulo">Acceso al sistema y roles</p>
        </div>
        {!mostrarForm && (
          <button type="button" className="boton--primario" onClick={() => setMostrarForm(true)}>
            + Nuevo usuario
          </button>
        )}
      </div>

      {mostrarForm && (
        <form onSubmit={enviar} noValidate className="formulario">
          <h3>Nuevo usuario</h3>

          <div className="formulario__fila">
            <label className="campo-bloque">
              <span className="etiqueta">Nombre</span>
              <input
                className={errores.nombre ? 'campo--error' : undefined}
                value={nombre}
                onChange={(e) => {
                  setNombre(e.target.value);
                  setErrores((a) => ({ ...a, nombre: undefined }));
                }}
              />
              {errores.nombre && <span className="error-campo">{errores.nombre}</span>}
            </label>

            <label className="campo-bloque">
              <span className="etiqueta">Email</span>
              <input
                type="email"
                className={errores.email ? 'campo--error' : undefined}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setErrores((a) => ({ ...a, email: undefined }));
                }}
              />
              {errores.email && <span className="error-campo">{errores.email}</span>}
            </label>
          </div>

          <div className="formulario__fila">
            <label className="campo-bloque">
              <span className="etiqueta">
                Contraseña <span className="etiqueta__opcional">(mínimo 6 caracteres)</span>
              </span>
              <input
                type="password"
                autoComplete="new-password"
                className={errores.password ? 'campo--error' : undefined}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setErrores((a) => ({ ...a, password: undefined }));
                }}
              />
              {errores.password && <span className="error-campo">{errores.password}</span>}
            </label>

            <label className="campo-bloque">
              <span className="etiqueta">Rol</span>
              <select value={rol} onChange={(e) => setRol(e.target.value as Rol)}>
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ETIQUETA_ROL[r]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {errorForm && <p className="error-campo">{errorForm}</p>}

          <div className="formulario__acciones">
            <button type="submit" className="boton--primario" disabled={guardando}>
              {guardando ? 'Guardando…' : 'Crear usuario'}
            </button>
            <button type="button" onClick={cerrarForm} disabled={guardando}>
              Cancelar
            </button>
          </div>
        </form>
      )}

      {cargando && <p>Cargando usuarios…</p>}
      {error && <p className="error-campo">No se pudo completar la operación: {error}</p>}

      {!cargando && (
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
                placeholder="Buscar por nombre o email…"
                aria-label="Buscar por nombre o email"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
              />
            </label>

            <select
              aria-label="Filtrar por rol"
              value={filtroRol}
              onChange={(e) => setFiltroRol(e.target.value as Rol | '')}
            >
              <option value="">Rol: Todos</option>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  Rol: {ETIQUETA_ROL[r]}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por estado"
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value as FiltroEstado)}
            >
              <option value="">Estado: Todos</option>
              <option value="activo">Estado: Activos</option>
              <option value="inactivo">Estado: Inactivos</option>
            </select>

            <span className="barra-filtros__contador">
              {filtrados.length} {filtrados.length === 1 ? 'usuario' : 'usuarios'}
            </span>
          </div>

          {filtrados.length === 0 ? (
            <p className="tarjeta-tabla__vacia">No hay usuarios para mostrar.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Email</th>
                  <th>Rol</th>
                  <th>Estado</th>
                  <th className="columna-acciones">Acción</th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map((u) => {
                  const esPropio = u._id === usuarioActual.id;
                  return (
                    <tr key={u._id}>
                      <td>
                        <span className="celda-cliente">
                          <span className="avatar" aria-hidden="true">
                            {iniciales(u.nombre)}
                          </span>
                          {u.nombre}
                          {esPropio && <span className="chip">Vos</span>}
                        </span>
                      </td>
                      <td>{u.email}</td>
                      <td>
                        <span className={`estado estado--rol-${u.rol}`}>{ETIQUETA_ROL[u.rol]}</span>
                      </td>
                      <td>
                        <span className={`estado estado--${u.activo ? 'activo' : 'inactivo'}`}>
                          {u.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td className="columna-acciones">
                        {esPropio ? (
                          '—'
                        ) : (
                          <button
                            type="button"
                            className={`boton--chico ${u.activo ? 'boton--peligro-suave' : ''}`}
                            onClick={() => void alternarActivo(u)}
                            disabled={procesandoId === u._id}
                          >
                            {u.activo ? 'Desactivar' : 'Activar'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}