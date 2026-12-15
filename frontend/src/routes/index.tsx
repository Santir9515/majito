import { createBrowserRouter, Navigate } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import LoginPage from '../pages/LoginPage';
import PedidosPage from '../pages/PedidosPage';
import CatalogoPage from '../pages/CatalogoPage';
import ImportacionPage from '../pages/ImportacionPage';
import UsuariosPage from '../pages/UsuariosPage';
import RutaPorRol from './RutaPorRol';
import RutaProtegida from './RutaProtegida';
import PedidoDetallePage from '../pages/PedidoDetallePage';
import InventarioPage from '../pages/InventarioPage';
import MovimientosPage from '../pages/MovimientosPage';
import ResumenPage from '../pages/ResumenPage';
import Inicio from './Inicio';

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    // Todo lo que está acá adentro exige sesión iniciada.
    element: <RutaProtegida />,
    children: [
      {
        path: '/',
        element: <MainLayout />,
        children: [
          { index: true, element: <Inicio /> },
          {
            path: 'resumen',
            element: (
              <RutaPorRol ruta="/resumen">
                <ResumenPage />
              </RutaPorRol>
            ),
          },
          { path: 'pedidos/:id', element: <PedidoDetallePage /> },
          { path: 'pedidos', element: <PedidosPage /> },
          { path: 'catalogo', element: <CatalogoPage /> },
          {
            path: 'inventario',
            element: (
              <RutaPorRol ruta="/inventario">
                <InventarioPage />
              </RutaPorRol>
            ),
          },
          {
            path: 'movimientos',
            element: (
              <RutaPorRol ruta="/movimientos">
                <MovimientosPage />
              </RutaPorRol>
            ),
          },
          {
            path: 'importacion',
            element: (
              <RutaPorRol ruta="/importacion">
                <ImportacionPage />
              </RutaPorRol>
            ),
          },
          {
            path: 'usuarios',
            element: (
              <RutaPorRol ruta="/usuarios">
                <UsuariosPage />
              </RutaPorRol>
            ),
          },
        ],
      },
    ],
  },
]);
