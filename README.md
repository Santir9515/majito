# Majito

Sistema interno de gestión de pedidos por tickets para **Cerámica Maja SRL**, desarrollado como Trabajo Final Integrador de la Tecnicatura Universitaria en Programación.

## 1. Problema

Cerámica Maja SRL gestiona sus pedidos de forma manual y fragmentada. Un cliente puede realizar un pedido de dos maneras: a través de un vendedor viajante que lo visita, o enviando un mensaje directamente a administración. A partir de ahí, el pedido recorre un circuito informal: administración revisa stock, acuerda precio y cantidades, y traslada la información a depósito, que prepara el pedido y finalmente lo deriva a facturación.

Este circuito se sostiene hoy por canales no estructurados —papel, WhatsApp y comunicación oral entre áreas— lo que provoca pérdida de detalles de pedidos, demoras por mala comunicación entre sectores, y ausencia de un registro trazable del estado de cada pedido.

## 2. Objetivo

Desarrollar un sistema interno de gestión de pedidos basado en tickets, que digitalice y ordene el circuito actual (recepción del pedido → revisión de stock y precio en administración → preparación en depósito → facturación), garantizando trazabilidad y reduciendo la dependencia de canales informales.

> En toda la documentación, *pedido* y *ticket* se usan como sinónimos: el ticket es la representación del pedido en el sistema.

## 3. Alcance (MVP)

Sistema de uso interno (vendedores, administración y depósito), sin portal para el cliente final en esta primera instancia:

- Carga de pedidos por vendedores y administración (originados por vendedor viajante o consulta directa del cliente).
- Gestión de tickets con historial de cambios. Flujo principal de estados: creado → en revisión → en preparación → listo para facturar → facturado → entregado → cerrado. Además, un ticket puede terminar en **rechazado** (el pedido no se puede cumplir) o en **anulado** (hasta facturado inclusive, o un rechazado sin reemplazos; solo por Administración).
- Consulta de stock, precios y cantidades al acordar el pedido.
- Acciones de depósito sobre cada pedido para registrar su preparación y su entrega.
- Gestión de usuarios por tres roles: **Vendedor**, **Administración** y **Depósito**. Administración puede hacer lo de los otros roles, salvo confirmar que un pedido está listo para facturar, que es exclusivo de Depósito. Es la única que anula tickets y gestiona stock, usuarios y precios de catálogo.
- Migración del control de stock desde Tango Gestión hacia la base de datos propia, pasando a ser esta última la fuente de verdad a partir de la migración. Desde entonces, el módulo de stock de Tango deja de utilizarse.

## 4. Modalidad de implementación

El sistema se desarrolla como una **aplicación web responsiva**, accesible desde el navegador en distintos dispositivos según el contexto de uso de cada rol:

- **Administración:** PC de escritorio en oficina.
- **Vendedor viajante:** tablet provista por la empresa, durante la visita al cliente.
- **Depósito:** tablet o celular, durante la preparación del pedido en el depósito.

Se optó por una única aplicación web adaptable (responsive) en lugar de aplicaciones nativas independientes, dado que ningún rol requiere funcionalidades exclusivas de dispositivo (cámara, GPS, notificaciones push), y este enfoque permite mantener un solo código base para los tres contextos de uso, dentro del tiempo disponible para el proyecto.

## 5. Justificación del proyecto

La implementación de Majito se justifica por el impacto directo en la eficiencia operativa de Cerámica Maja SRL, transformando un circuito informal en un proceso auditable y trazable. Al centralizar la operación, se identifican cuellos de botella y se asignan responsabilidades claras en cada etapa del ticket.

Desde el punto de vista técnico, el proyecto adopta un stack moderno que equilibra flexibilidad y robustez. La combinación de React y NestJS permite un desarrollo modular, facilitando el mantenimiento y futuras extensiones (como un eventual portal de clientes). La elección de MongoDB es estratégica: permite representar el historial dinámico y variable de los tickets sin las rigideces de un esquema relacional. Los riesgos de consistencia en operaciones críticas (como el descuento de stock) se resuelven con operaciones atómicas condicionadas en la base de datos (el stock solo se descuenta si alcanza) y la reversión de lo ya aplicado si la operación falla.

## 6. Stack tecnológico

| Componente | Tecnología |
|---|---|
| Frontend | React + TypeScript |
| Backend | Node.js + NestJS |
| Base de datos | MongoDB (MongoDB Atlas) |
| Despliegue | Vercel (frontend) · Render (backend) · MongoDB Atlas (DB) |
| Control de versiones | GitHub |

## 7. Integrantes y plan de trabajo

| Integrante | Responsabilidad principal |
|---|---|
| Santiago Rodríguez | Arquitectura backend (NestJS), modelado de la base en MongoDB, desarrollo de la API y de la lógica de negocio (flujo de estados del ticket, validaciones de stock). |
| Maximiliano Yamil Rojas | Desarrollo del frontend en React, relevamiento y validación de reglas de negocio con Cerámica Maja SRL (estados del ticket, permisos por rol, casos particulares del proceso). |

Ambos integrantes participan en la definición conjunta del modelo de datos y las decisiones de arquitectura antes de la 2.ª entrega.

## Documentación

Toda la documentación del proyecto está en la carpeta `docs/`.

| Documento | Contenido |
|---|---|
| [Requerimientos](docs/Majito_Requerimientos.md) | Requerimientos funcionales (RF) y no funcionales (RNF) |
| [Casos de uso e historias de usuario](docs/Majito_Casos_de_Uso_e_Historias_de_Usuario.md) | CU-01 a CU-21, con actores y flujos |
| [Reglas de negocio](docs/Majito_Reglas_de_Negocio.md) | Estados del ticket, permisos por rol y política de stock |
| [Esquema de base de datos](docs/Majito_Esquema_Base_de_Datos_V2.md) | Colecciones, campos y relaciones |
| [Diagramas](docs/Majito_Diagramas.md) | Estados, DER, actividades, secuencia, componentes, arquitectura, despliegue y casos de uso |
| [Matriz de trazabilidad](docs/Majito_Matriz_de_Trazabilidad.md) | Requerimiento, caso de uso, backend y estado de implementación |
| [API del backend](docs/Majito_API.md) | Rutas, datos de entrada y convenciones (versión provisional) |
| [Listado de módulos](docs/Majito_Listado_de_Modulos_2da_entrega.md) | Módulos del sistema y su alcance |

## Estado de implementación

El detalle requerimiento por requerimiento está en la [Matriz de Trazabilidad](docs/Majito_Matriz_de_Trazabilidad.md). Resumen:

- **Backend (NestJS + MongoDB): implementado.** Tickets con su ciclo de estados, productos con stock y precio de costo, movimientos de stock (append-only), usuarios con roles e inicio de sesión.
- **Frontend (React + TypeScript): implementado en lo principal.** Login contra la API; listado de pedidos con filtro por estado, del más nuevo al más viejo y con actualización automática; alta de pedidos (Vendedor y Administración); detalle con historial; cambios de estado según el rol (avanzar, rechazar, anular); pedidos de reemplazo desde un rechazado; Catálogo e Inventario con precio de costo para Administración; panel de Usuarios (alta, inactivación y reactivación). Adaptado a celular.
- **Pendiente:** la edición de tickets (RF-16) y los comentarios (RF-17) no están implementados. El alta de productos, la modificación de precios y los ajustes y movimientos de stock están disponibles solo por API. Vendedor y Depósito todavía no ven el stock en la interfaz, y el historial no muestra el nombre del usuario.

### Limitaciones conocidas

- El inicio de sesión valida email y contraseña, pero **no emite token (JWT)**: el backend identifica al usuario por `usuarioId` y valida su rol en cada operación. La autenticación con tokens y guards queda como trabajo futuro.
- Los endpoints de alta y edición de usuarios no están protegidos.
- El precio de costo solo se devuelve a usuarios de Administración, pero esa protección depende del `usuarioId` enviado por el cliente hasta que se incorpore JWT.
- Los tests unitarios del backend no se ejecutan por un problema de configuración entre TypeScript y Jest (error TS5011). El sistema se verificó con pruebas manuales y una guía de pruebas por rol.
- El listado de pedidos no está paginado. Con 5 usuarios simultáneos responde en menos de 2 segundos (RNF-10, medido el 10/12/2026), pero el tiempo crece con la cantidad de pedidos.

## Despliegue

| Componente | Plataforma | URL |
|---|---|---|
| Base de datos | MongoDB Atlas | — |
| Backend (API) | Render (plan gratuito) | https://majito.onrender.com |
| Frontend | Vercel | https://majito-theta.vercel.app |

Cada merge a `main` se despliega automáticamente en Render y en Vercel.

**Variables de entorno**

- Backend: `MONGODB_URI` (conexión a Atlas), `CORS_ORIGIN` (origen del frontend, separados por coma si son varios), `NODE_VERSION`.
- Frontend: `VITE_API_URL` (URL base de la API).

> **Aviso:** el plan gratuito de Render duerme el servicio tras ~15 minutos sin uso. La primera petición posterior puede tardar alrededor de 1 minuto en responder.

**Usuarios de demostración:** `admin@majito.com` (Administración), un vendedor y un depósito. Las contraseñas se entregan por fuera del repositorio.

## Estructura del repositorio

```
majito/
├── frontend/     # Aplicación React
├── backend/      # API NestJS
└── docs/         # Informes y entregas
```

## Instalación

Requisitos: Node.js 22 (LTS) y una base MongoDB (por ejemplo, MongoDB Atlas).

### Backend
```bash
cd backend
cp .env.example .env   # completar MONGODB_URI con la conexión a MongoDB
npm install
npm run start:dev
```

La API queda disponible en `http://localhost:3000`.

### Frontend
```bash
cd frontend
npm install
npm run dev
```
La aplicación queda disponible en `http://localhost:5173`. En desarrollo, Vite redirige las llamadas a `/api` al backend local, que tiene que estar corriendo.