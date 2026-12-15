import { Navigate } from 'react-router-dom';
import { useSesion } from '../hooks/useSesion';

// Pantalla de entrada según el rol: Administración ve el Resumen; el resto, Pedidos.
export default function Inicio() {
  const { usuario } = useSesion();
  const destino = usuario?.rol === 'administracion' ? '/resumen' : '/pedidos';
  return <Navigate to={destino} replace />;
}