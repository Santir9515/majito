# Majito — Matriz de trazabilidad
 
Relaciona cada requerimiento con los casos de uso que lo cubren, con el punto de entrada del
backend y con su estado de implementación. Los requerimientos son los de
`Majito_Requerimientos.md` y los casos de uso, los de `Majito_Casos_de_Uso_e_Historias_de_Usuario.md`.
 
Estado de implementación (al 10/12/2026):

- **Hecho:** implementado y probado.
- **Parcial:** implementado en parte; la columna de notas dice qué falta.
- **Pendiente:** todavía no implementado.

El estado considera el sistema completo: backend y frontend, ambos desplegados. Cuando una función existe en el backend pero no tiene pantalla, la nota dice "solo por API".
 
## 1. Requerimientos funcionales
 
| Requerimiento | Casos de uso | Backend | Estado | Notas |
|---|---|---|---|---|
| RF-01 Login con email y contraseña | CU-01 | `POST /auth/login` | Parcial | Valida email y contraseña y rechaza a los usuarios inactivos. No emite token: las acciones siguen identificándose con `usuarioId`. |
| RF-02 Tres roles con permisos y vistas diferenciadas | CU-01, CU-17 | `users`, validación de rol en `tickets` | Hecho | El backend valida el rol en el alta, las transiciones, el rechazo, la anulación y los reemplazos. El frontend muestra a cada rol solo sus secciones y acciones. La identidad se basa en `usuarioId`, sin token (ver RF-01). |
| RF-03 Contraseñas hasheadas, no expuestas | CU-01, CU-17 | `POST /users`, `PATCH /users/:id` | Hecho | Hash con bcrypt; `passwordHash` se excluye de todas las respuestas. |
| RF-04 Alta e inactivación de usuarios | CU-17 | `POST /users`, `DELETE /users/:id`, `PATCH /users/:id` | Hecho | Administración da de alta, inactiva y reactiva usuarios desde el panel de Usuarios. `DELETE` marca `activo = false`. Los servicios de tickets y de movimientos rechazan a los usuarios inactivos (403), y el login también. |
| RF-05 Crear ticket con cliente, ítems y notas | CU-02 | `POST /tickets` | Hecho | Solo Vendedor y Administración; el backend valida el rol. |
| RF-06 Transiciones válidas por rol | CU-04, CU-05, CU-06, CU-07, CU-08, CU-09 | `PATCH /tickets/:id/avanzar` | Hecho | El paso a "listo_para_facturar" es exclusivo de Depósito. El frontend muestra a cada rol solo las transiciones que puede hacer. |
| RF-09 Historial de cambios de estado | CU-19 | campo `historial` de `GET /tickets/:id` | Hecho | Cada cambio registra usuario y fecha. El detalle del pedido muestra fecha, estado y motivo; falta mostrar el nombre del usuario, porque el backend devuelve solo su id. |
| RF-11 Consultar stock al crear o revisar un ticket | CU-14, CU-04 | `GET /productos`, `GET /productos/:id` | Parcial | La API devuelve el stock, pero en el frontend solo lo ve Administración, en Inventario. Falta mostrarlo a Vendedor y Depósito. |
| RF-12 Carga inicial de stock desde planilla de Tango | CU-20 | `POST /movimientos-stock` (tipo `migracion_inicial`) | Parcial | Se carga producto por producto, solo por API. Falta la importación masiva desde planilla. |
| RF-13 Stock gestionado solo desde Majito | CU-16, CU-20 | `POST /movimientos-stock` | Hecho | Los ajustes manuales se hacen solo por API. |
| RF-14 Registro de cada movimiento de stock | CU-15, CU-16, CU-20 | `POST /movimientos-stock`, `GET /movimientos-stock/producto/:productoId` | Parcial | Los movimientos se registran siempre. Se consultan por producto y solo por API; falta un listado general. |
| RF-18 Cargar y modificar el precio de venta y de costo (solo Administración) | CU-18 | `POST /productos`, `PATCH /productos/:id` | Hecho | Exige un usuario de Administración activo (`usuarioId`). Solo por API: el frontend no tiene pantalla de alta o edición de productos. |
| RF-19 Paneles de inventario y de catálogo con precio de costo (Administración) | CU-21 | `GET /productos`, `GET /productos/:id` | Hecho | El backend devuelve el costo solo a Administración. El Catálogo muestra precio de lista y de costo; el Inventario, stock actual y precio de costo. Ambos son de solo consulta. |
 
## 2. Requerimientos no funcionales
 
| Requerimiento | Cómo se cumple | Estado | Notas |
|---|---|---|---|
| RNF-01 Aplicación web responsiva | Frontend React + Vite | Hecho | En pantallas angostas el menú pasa a una barra superior y las tablas se deslizan horizontalmente. Probado en celular. |
| RNF-02 Pantallas simples para depósito y vendedor | Frontend, vistas por rol | Hecho | El vendedor crea pedidos y reemplazos; depósito avanza y rechaza desde el detalle del pedido. |
| RNF-03 Acceso restringido por rol | Validación de rol en el backend | Parcial | Depende de la autenticación (RF-01). |
| RNF-04 Hash de contraseñas y HTTPS | bcrypt en el backend; HTTPS en el despliegue | Hecho | Contraseñas con hash bcrypt. HTTPS provisto por Render y Vercel. |
| RNF-05 Despliegue en la nube | Vercel, Render y MongoDB Atlas | Hecho | Base en Atlas, backend en Render y frontend en Vercel. Ver la sección "Despliegue" del README. |
| RNF-06 Código en módulos independientes | Módulos `users`, `tickets`, `productos`, `movimientos-stock` | Hecho | |
| RNF-07 Repositorio único con ramas y Pull Requests | GitHub | Hecho | |
| RNF-08 Consistencia del stock ante concurrencia | Operación atómica condicionada, sin transacciones | Hecho | Verificado el 27/10/2026: con stock 1 y dos tickets, se factura exactamente uno y el stock final es 0. |
| RNF-09 Precio de costo visible solo para Administración | `precioCosto` está excluido por defecto de las consultas y solo se incluye para un Administración activo | Parcial | La identificación por `usuarioId` no está autenticada: la restricción real depende del login (RF-01). |
| RNF-10 Rendimiento de listado de pedidos y catálogo | Medición de tiempos de respuesta del backend desplegado | Hecho | Dos mediciones con 5 usuarios simultáneos y 100 solicitudes por ruta, sin contar el arranque en frío de Render. 10/12/2026: p95 de 1,24 s en el listado de pedidos y de 0,46 s en el catálogo. 13/12/2026 (dos corridas, 16:36 y 16:42): p95 de 498 a 600 ms en `/tickets` y de 303 a 311 ms en `/productos`, sin errores. Pruebas hechas desde una PC y con el volumen de datos de ese momento. |

## 3. Verificación cruzada
 
- Todos los RF tienen al menos un caso de uso, y todos los casos de uso (CU-01 a CU-21) están cubiertos por al menos un RF.
- Queda como trabajo futuro: autenticación con token (JWT), edición de tickets (RF-16), comentarios de avance (RF-17), importación masiva del stock inicial (RF-12), listado general de movimientos (RF-14), mostrar el stock a Vendedor y Depósito (RF-11), el nombre del usuario en el historial (RF-09) y pantallas para productos y ajustes de stock, que hoy se gestionan solo por API.
 