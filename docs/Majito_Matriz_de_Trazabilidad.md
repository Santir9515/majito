# Majito — Matriz de trazabilidad
 
Relaciona cada requerimiento con los casos de uso que lo cubren, con el punto de entrada del
backend y con su estado de implementación. Los requerimientos son los de
`Majito_Requerimientos.md` y los casos de uso, los de `Majito_Casos_de_Uso_e_Historias_de_Usuario.md`.
 
Estado de implementación (al 15/12/2026):
 
- **Hecho:** implementado y probado.
- **Parcial:** implementado en parte; la columna de notas dice qué falta.
- **Pendiente:** todavía no implementado.
 
El estado considera el sistema completo: backend y frontend, ambos desplegados. Cuando una función existe en el backend pero no tiene pantalla, la nota dice "solo por API".
 
## 1. Requerimientos funcionales
 
| Requerimiento | Casos de uso | Backend | Estado | Notas |
|---|---|---|---|---|
| RF-01 Login con email y contraseña | CU-01 | `POST /auth/login` | Parcial | Valida email y contraseña y rechaza a los usuarios inactivos. No emite token: las acciones siguen identificándose con `usuarioId`. |
| RF-02 Tres roles con permisos y vistas diferenciadas | CU-01, CU-17 | `users`, validación de rol en `tickets`, `productos` y `movimientos-stock` | Hecho | El backend valida el rol en el alta, las transiciones, el rechazo, la anulación, los reemplazos, los precios, la importación y los ajustes de stock. El frontend muestra a cada rol solo sus secciones y acciones. La identidad se basa en `usuarioId`, sin token (ver RF-01). |
| RF-03 Contraseñas hasheadas, no expuestas | CU-01, CU-17 | `POST /users`, `PATCH /users/:id` | Hecho | Hash con bcrypt; `passwordHash` se excluye de todas las respuestas. |
| RF-04 Alta e inactivación de usuarios | CU-17 | `POST /users`, `DELETE /users/:id`, `PATCH /users/:id` | Hecho | Administración da de alta, inactiva y reactiva usuarios desde el panel de Usuarios, con búsqueda y filtros por rol y estado. `DELETE` marca `activo = false`. Los servicios de tickets y de movimientos rechazan a los usuarios inactivos (403), y el login también. |
| RF-05 Crear ticket con cliente, ítems y notas | CU-02 | `POST /tickets` | Hecho | Solo Vendedor y Administración; el backend valida el rol y la cantidad de cada ítem según la unidad del producto (RF-20). |
| RF-06 Transiciones válidas por rol | CU-04, CU-05, CU-06, CU-07, CU-08, CU-09 | `PATCH /tickets/:id/avanzar` | Hecho | El paso a "listo_para_facturar" es exclusivo de Depósito. El frontend muestra a cada rol solo las transiciones que puede hacer. |
| RF-07 Anular (de creado a facturado, o rechazado sin reemplazos) | CU-13 | `PATCH /tickets/:id/anular` | Hecho | Exclusivo de Administración, con motivo obligatorio. Al anular un facturado se reintegra el stock (`reintegro_anulacion`). |
| RF-08 Rechazar y crear reemplazos | CU-11, CU-12 | `PATCH /tickets/:id/rechazar`, `POST /tickets/:id/reemplazo` | Hecho | Reemplazos múltiples (`ticketsReemplazoIds`), vinculados en ambos sentidos. Disponible desde el detalle del pedido en el frontend. |
| RF-09 Historial de cambios de estado | CU-19 | campo `historial` de `GET /tickets/:id` | Hecho | Cada cambio registra usuario y fecha. El detalle del pedido muestra fecha, estado y motivo; falta mostrar el nombre del usuario, porque el backend devuelve solo su id. |
| RF-10 No facturar un ticket que no está listo | CU-07 | `PATCH /tickets/:id/avanzar` | Hecho | |
| RF-11 Consultar stock al crear o revisar un ticket | CU-02, CU-04, CU-14 | `GET /productos`, `GET /productos/:id` | Hecho | Al cargar un pedido o un reemplazo, cada producto muestra su stock, y si la cantidad pedida lo supera aparece un aviso que no bloquea el pedido. Administración ve el stock en el Inventario. El Catálogo todavía no muestra el stock a Vendedor y Depósito. |
| RF-12 Carga inicial de stock desde planilla de Tango | CU-20 | `POST /productos/importar` | Hecho | Pantalla de Importación: lee el Excel de Tango (.xls o .xlsx), simula, informa fila por fila y confirma. Probado con la exportación real de Tango: 69 productos importados y 6 rechazados por stock con decimales en piezas, que se importaron tras corregirlos. |
| RF-13 Stock gestionado solo desde Majito | CU-16, CU-20 | `POST /movimientos-stock` | Hecho | Desde el Inventario, Administración registra ingresos y bajas como ajustes manuales con motivo. |
| RF-14 Registro de cada movimiento de stock | CU-15, CU-16, CU-20 | `POST /movimientos-stock`, `GET /movimientos-stock`, `GET /movimientos-stock/producto/:productoId` | Hecho | Todo cambio de stock queda registrado. Los ingresos exigen comprobante (el backend lo valida). La sección Movimientos muestra el historial completo con producto, tipo, cantidad, usuario, comprobante, motivo y pedido, filtrable por producto, tipo y fechas. |
| RF-15 Descontar stock al facturar, sin reserva | CU-07, CU-13 | `PATCH /tickets/:id/avanzar` | Hecho | Si un ítem no alcanza, no se factura nada. El descuento es atómico y redondea a 2 decimales. |
| RF-16 Editar cliente, ítems, cantidades y notas según rol y estado | CU-03 | — | Pendiente | Falta un endpoint de edición de tickets (por ejemplo `PATCH /tickets/:id`). |
| RF-17 Comentarios de avance con autor y fecha | CU-10 | — | Pendiente | Falta el endpoint y el campo para guardar los comentarios en el ticket. |
| RF-18 Precios y activación de productos (solo Administración) | CU-18 | `POST /productos`, `PATCH /productos/:id` | Hecho | Administración edita los precios desde el Catálogo y activa o inactiva productos desde el Inventario. Un producto inactivo no aparece al cargar pedidos. El alta individual de productos es solo por API; los productos se cargan con la importación (RF-12). |
| RF-19 Paneles de inventario y de catálogo con precio de costo (Administración) | CU-21 | `GET /productos`, `GET /productos/:id` | Hecho | El backend devuelve el costo solo a Administración. El Catálogo muestra precio de lista, costo y margen, y marca los productos sin precio. El Inventario muestra stock, situación (sin stock, bajo o normal), costo y valor al costo. |
| RF-20 Unidades de medida (m² y piezas) | CU-02, CU-12, CU-14, CU-16, CU-20 | `productos.unidad`, validación en `tickets` y `movimientos-stock` | Hecho | La unidad se importa de Tango. Backend y frontend validan hasta 2 decimales en m² y enteros en piezas. El stock se redondea a 2 decimales en una actualización atómica. Todas las pantallas muestran cada cantidad con su unidad. |
| RF-21 Panel de resumen para Administración | CU-22 | `GET /resumen` | Hecho | Pantalla de inicio de Administración. Los conteos se calculan en la base, sin traer todos los documentos. Cada indicador lleva a Pedidos filtrado por estado, al detalle del pedido, al Inventario, al Catálogo o a Movimientos. |
 
## 2. Requerimientos no funcionales
 
| Requerimiento | Cómo se cumple | Estado | Notas |
|---|---|---|---|
| RNF-01 Aplicación web responsiva | Frontend React + Vite | Hecho | En pantallas angostas el menú pasa a una barra superior, los formularios se apilan y las tablas se deslizan horizontalmente. Probado en celular. |
| RNF-02 Pantallas simples para depósito y vendedor | Frontend, vistas por rol | Hecho | El vendedor crea pedidos y reemplazos con validación por campo; depósito avanza y rechaza desde el detalle del pedido. |
| RNF-03 Acceso restringido por rol | Validación de rol en el backend | Parcial | Depende de la autenticación (RF-01). |
| RNF-04 Hash de contraseñas y HTTPS | bcrypt en el backend; HTTPS en el despliegue | Hecho | Contraseñas con hash bcrypt. HTTPS provisto por Render y Vercel. |
| RNF-05 Despliegue en la nube | Vercel, Render y MongoDB Atlas | Hecho | Base en Atlas, backend en Render y frontend en Vercel. Ver la sección "Despliegue" del README. |
| RNF-06 Código en módulos independientes | Módulos `users`, `tickets`, `productos`, `movimientos-stock` | Hecho | |
| RNF-07 Repositorio único con ramas y Pull Requests | GitHub | Hecho | |
| RNF-08 Consistencia del stock ante concurrencia | Operación atómica condicionada, sin transacciones | Hecho | Verificado el 27/10/2026: con stock 1 y dos tickets, se factura exactamente uno y el stock final es 0. Desde la incorporación de decimales, la misma operación atómica también redondea a 2 decimales. |
| RNF-09 Precio de costo visible solo para Administración | `precioCosto` está excluido por defecto de las consultas y solo se incluye para un Administración activo | Parcial | La identificación por `usuarioId` no está autenticada: la restricción real depende del login (RF-01). |
| RNF-10 Rendimiento de listado de pedidos y catálogo | Medición de tiempos de respuesta del backend desplegado | Hecho | Dos mediciones con 5 usuarios simultáneos y 100 solicitudes por ruta, sin contar el arranque en frío de Render. 10/12/2026: p95 de 1,24 s en el listado de pedidos y de 0,46 s en el catálogo (máximos de 1,67 s y 1,40 s). 13/12/2026 (dos corridas, 16:36 y 16:42): p95 de 0,50 a 0,60 s en `/tickets` y de 0,30 a 0,31 s en `/productos`, sin errores. 15/12/2026 (dos corridas, 05:44 y 05:50, con el catálogo de Tango importado: 75 productos y 1 pedido): p95 de 0,35 a 0,66 s en `/tickets` y de 0,50 a 0,60 s en `/productos`, sin errores; la medición de `/tickets` se hizo con un solo pedido en la base. Pruebas hechas desde una PC y con el volumen de datos de cada momento. |
 
## 3. Verificación cruzada
 
- Todos los RF tienen al menos un caso de uso, y todos los casos de uso (CU-01 a CU-21) están cubiertos por al menos un RF.
- Queda como trabajo futuro: autenticación con token (JWT), edición de tickets (RF-16), comentarios de avance (RF-17), el nombre del usuario en el historial del pedido (RF-09), restringir a Administración las rutas de usuarios, el stock visible en el Catálogo para Vendedor y Depósito, una pantalla de alta individual de productos, un stock mínimo propio de cada producto (hoy se usa un umbral general por unidad) y la paginación del listado de pedidos en el backend.
 