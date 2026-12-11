# Majito – Listado de Módulos
 
**Trabajo Final Integrador – 2.ª entrega**
 
**Equipo:** Santiago Rodríguez (backend/arquitectura) y Maximiliano Rojas (frontend/relevamiento)
 
## 1. Contexto
 
Majito es el sistema interno de gestión de pedidos por tickets para Cerámica Maja SRL, que digitaliza el circuito actual (recepción del pedido → revisión de stock y precio → preparación en depósito → facturación), dando trazabilidad a cada pedido.
 
Este listado de módulos, junto con el esquema de base de datos, actualiza la propuesta original (agosto 2026) con los cambios acordados con el tutor y describe el alcance implementado en la entrega final. El estado detallado de cada requerimiento está en la matriz de trazabilidad.
 
## 2. Evolución respecto a la propuesta original
 
| Aspecto | Propuesta original (ago. 2026) | Versión actual |
|---|---|---|
| Estados del pedido | 5 estados (creado, en revisión, en preparación, listo para facturar, cerrado) | 9 estados (creado, en_revision, en_preparacion, listo_para_facturar, facturado, entregado, cerrado, anulado, rechazado) |
| Roles | 5 (vendedor, administración, depósito, facturación, logística) | 3 (Vendedor, Administración, Depósito) |
| Stock | Migración completa del stock a Majito; Tango queda como registro histórico | Confirmado: se mantiene la migración completa. Majito pasa a ser la única fuente de verdad del stock a partir de la migración inicial desde Tango. Se evaluó un modelo alternativo de reserva/comprometido con Tango como verdad física, pero se descartó por la complejidad adicional que agregaba sin necesidad, dado el tiempo disponible para el proyecto. |
| Módulos | Stock y productos mencionados solo en el esquema de datos, sin módulo funcional propio; historial descripto como característica de Pedidos | Catálogo de Productos e Inventario se separan como módulos propios; Historial pasa a describirse como capacidad transversal del sistema |
 
## 3. Listado de módulos
 
### 3.1 Módulo de Autenticación y Usuarios

- Inicio de sesión con email y contraseña; los usuarios inactivos no pueden ingresar
- 3 roles: Vendedor, Administración, Depósito, con secciones y acciones habilitadas según el rol
- Panel de Usuarios (solo Administración): alta de usuarios con su rol, inactivación y reactivación
- Fuera de alcance de esta entrega: autenticación con token (JWT)

### 3.2 Módulo de Catálogo de Productos

- Consulta del catálogo: código, nombre, categoría, precio de venta y estado
- Visibilidad de precios por rol: Vendedor y Administración ven el precio de venta; Depósito no ve precios. El precio de costo lo ve solo Administración
- Alta de productos y modificación de precios de venta y de costo: solo Administración, disponibles por API (usadas para la carga inicial y para pruebas); no forman parte de la interfaz en esta entrega
- Fuera de alcance de esta entrega: búsqueda y filtros en el catálogo, y la baja de productos

### 3.3 Módulo de Inventario

- Panel de Inventario (solo Administración): stock actual y precio de costo de cada producto
- Carga inicial del stock migrado desde Tango y ajustes manuales, con motivo, disponibles por API
- Registro de cada movimiento de stock (carga inicial, ajuste manual, descuento por facturación y reintegro por anulación), consultable por producto mediante la API
- Es la fuente de verdad de stock para el Módulo de Gestión de Pedidos; no incluye en esta entrega reposición automática, alertas de stock mínimo ni una pantalla de movimientos

### 3.4 Módulo de Gestión de Pedidos (núcleo del sistema)

- Alta de pedido (Vendedor y Administración) con cliente, uno o más ítems y notas libres (ej. "pago por adelantado", "embalar en pallet")
- Listado de pedidos con filtro por estado, ordenado del más nuevo al más viejo, que se actualiza solo
- Detalle del pedido con sus ítems, su historial y las acciones disponibles según el rol y el estado
- Transición por los 9 estados del pedido, incluyendo rechazo (por falta de stock o diferencia detectada en depósito, con uno o más tickets de reemplazo vinculados al original) y anulación (disponible hasta facturado inclusive, con motivo obligatorio y reintegro automático de stock si ya estaba facturado; la factura y su nota de crédito se gestionan por separado en Tango, fuera de Majito)
- Descuento automático del stock al facturar: si algún ítem no alcanza, el pedido no se factura
- El seguimiento de cambios de estado del pedido se registra mediante la capacidad transversal de Historial (ver sección 4)
- Fuera de alcance de esta entrega: edición de pedidos y comentarios de avance

### 3.5 Módulo de Administración/Excepciones
 
- Registro de motivo de anulación (mediante el Historial del pedido correspondiente)
- Anulación de pedidos ya facturados: Majito anula el pedido y reintegra el stock, pero no anula la factura; la nota de crédito la emite Administración en Tango. Administración debe anular recién cuando la mercadería haya vuelto al depósito; el sistema no controla este punto
- Gestión del rechazo de pedidos y su vínculo con el ticket de reemplazo
- Base para la futura extensión "Manejo de Devoluciones" (pedidos ya entregados) — fuera de alcance de esta entrega
### 3.6 Módulo de Reportes/Consulta Histórica
 
Fuera de alcance de esta entrega. El foco de esta versión es la gestión operativa de tickets, no la analítica. Queda documentado como mejora futura para el informe final.
 
## 4. Capacidades transversales
 
### 4.1 Historial
 
El historial no es un módulo aislado, sino una capacidad transversal del sistema: registra quién hizo un cambio, cuándo y con qué motivo (cuando corresponde), y queda disponible para consulta desde el pedido al que pertenece.
 
En esta entrega aplica al ciclo de vida del pedido (cambios de estado, anulaciones, rechazos), pero está pensada para extenderse a otras entidades del sistema (por ejemplo, movimientos de inventario) a medida que el proyecto lo requiera. Se destaca como capacidad propia porque es clave para la trazabilidad que es el objetivo central de Majito, y por eso también será un punto fuerte a mostrar en la defensa.
