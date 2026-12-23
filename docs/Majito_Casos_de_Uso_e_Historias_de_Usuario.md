# Majito – Casos de Uso e Historias de Usuario
**Sistema de gestión de pedidos por tickets — Cerámica Maja SRL**
 
Este documento se basa en las *Reglas de Negocio* vigentes (estados, roles, matriz de permisos, stock y precios).
 
## 1. Actores
 
| Actor | Descripción |
|---|---|
| Vendedor | Vendedor viajante. Carga pedidos desde tablet durante la visita al cliente. |
| Depósito | Prepara físicamente los pedidos y registra su avance (tablet o celular). |
| Administración | Encargado autorizado por gerencia. Opera el día a día como cualquier rol y es el único que anula pedidos, maneja stock, productos, usuarios y precios de catálogo. |
 
> Administración puede realizar las acciones de los otros roles, con una excepción: el paso de En preparación a Listo para facturar es exclusivo de Depósito, porque confirma que el pedido está físicamente armado. En cada caso de uso se indica el actor principal; donde figura "Administración" como alternativa, es porque la matriz de permisos se lo permite.
 
## 2. Listado de casos de uso
 
| Código | Caso de uso | Actores |
|---|---|---|
| CU-01 | Iniciar sesión | Todos |
| CU-02 | Crear pedido | Vendedor, Administración |
| CU-03 | Editar pedido | Vendedor (solo en Creado), Administración (hasta Listo para facturar) |
| CU-04 | Revisar pedido (Creado → En Revisión) | Administración |
| CU-05 | Iniciar preparación (En Revisión → En preparación) | Depósito, Administración |
| CU-06 | Marcar pedido listo para facturar | Depósito |
| CU-07 | Facturar pedido | Administración |
| CU-08 | Registrar entrega | Depósito, Administración |
| CU-09 | Cerrar pedido | Administración |
| CU-10 | Agregar comentario de avance | Depósito, Administración |
| CU-11 | Rechazar pedido | Depósito, Administración |
| CU-12 | Crear ticket de reemplazo | Vendedor, Administración |
| CU-13 | Anular pedido | Administración |
| CU-14 | Consultar catálogo y stock | Todos |
| CU-15 | Ver movimientos de stock | Administración |
| CU-16 | Ajustar stock manualmente | Administración |
| CU-17 | Gestionar usuarios | Administración |
| CU-18 | Gestionar precios y estado de los productos | Administración |
| CU-19 | Consultar pedido e historial | Todos (ver nota en sección 5) |
| CU-20 | Importar catálogo y stock inicial desde Tango | Administración |
| CU-21 | Consultar paneles de inventario y catálogo | Administración |
| CU-22 | Consultar panel de resumen | Administración |
 
## 3. Detalle de casos de uso
 
### CU-01 – Iniciar sesión
- **Actor:** cualquier usuario activo.
- **Flujo principal:** el usuario ingresa sus credenciales → el sistema las valida → el sistema muestra las pantallas y acciones que corresponden a su rol.
- **Alternativo:** credenciales inválidas o usuario inactivo → el sistema rechaza el acceso con un mensaje.
 
### CU-02 – Crear pedido
- **Actor:** Vendedor, Administración.
- **Precondición:** sesión iniciada.
- **Flujo principal:** el actor ingresa cliente, uno o más ítems (producto y cantidad) y, opcionalmente, notas libres (ej.: "pago por adelantado") → el sistema valida los datos obligatorios → copia nombre, código y unidad de cada producto desde el catálogo → crea el pedido en estado **Creado** y registra en el historial quién lo creó y cuándo.
- **Regla:** al elegir cada producto, el sistema muestra su stock disponible. Si la cantidad pedida lo supera, avisa, pero permite crear el pedido: el stock se controla al facturar (CU-07).
- **Regla:** la cantidad admite hasta 2 decimales en los productos en m² (por ejemplo, 1,22 m²) y solo enteros en los productos en piezas.
- **Regla:** solo se pueden pedir productos activos.
- **Regla:** el nombre, el código y la unidad del producto quedan fijos en el ítem; si el catálogo cambia después, el pedido conserva los datos originales. El pedido no maneja precios por ítem: el precio de referencia es el de catálogo, y los descuentos o precios especiales se aplican en la facturación, fuera del alcance de Majito.
- **Alternativo:** falta cliente, producto o cantidad, o la cantidad no respeta la unidad → el sistema no crea el pedido e indica el problema debajo de cada campo.
- **Postcondición:** pedido en estado Creado.
 
### CU-03 – Editar pedido
- **Actor:** Vendedor (solo mientras está en Creado), Administración (hasta Listo para facturar inclusive).
- **Flujo principal:** el actor modifica cliente, ítems, cantidades o notas → el sistema valida y guarda.
- **Alternativo:** un Vendedor intenta editar un pedido que ya no está en Creado → el sistema lo impide.
- **Alternativo:** Administración intenta editar un pedido que ya pasó de Listo para facturar → el sistema lo impide; la corrección se hace anulando el pedido (que reintegra el stock si estaba Facturado) y creando uno nuevo.
- **Regla:** Depósito nunca modifica cliente, producto ni cantidad.
 
### CU-04 – Revisar pedido (Creado → En Revisión)
- **Actor:** Administración.
- **Precondición:** pedido en Creado.
- **Flujo principal:** Administración confirma stock, precio y cantidades → pasa el pedido a **En Revisión** → el sistema registra el cambio en el historial.
- **Alternativo:** el stock no alcanza → Administración rechaza el pedido (CU-11).
 
### CU-05 – Iniciar preparación (En Revisión → En preparación)
- **Actor:** Depósito, Administración.
- **Precondición:** pedido en En Revisión.
- **Flujo principal:** el actor pasa el pedido a **En preparación** y el sistema registra el cambio.
- **Regla:** desde que el pedido sale de Creado, el Vendedor ya no puede modificarlo.
 
### CU-06 – Marcar pedido listo para facturar
- **Actor:** Depósito.
- **Precondición:** pedido En preparación.
- **Flujo principal:** el actor confirma que el pedido está armado → el sistema lo pasa a **Listo para facturar**.
- **Alternativo:** el depósito detecta una diferencia física respecto de lo cargado → rechaza el pedido (CU-11).
- **Regla:** esta transición es exclusiva de Depósito. Administración no puede marcar un pedido como listo para facturar, aunque sí rechazarlo o anularlo.
 
### CU-07 – Facturar pedido
- **Actor:** Administración.
- **Precondición:** pedido en Listo para facturar.
- **Flujo principal:** Administración emite la factura y el remito en Tango (fuera de Majito) y marca el pedido como **Facturado**, que indica que esos comprobantes ya se emitieron legalmente → el sistema **descuenta el stock automáticamente** y registra los movimientos de stock.
- **Alternativo:** el pedido no está en Listo para facturar, o ya está Facturado, Anulado o Rechazado → el sistema no permite facturar.
- **Alternativo:** algún producto no tiene stock suficiente → el sistema no factura, informa cuál falta y el pedido queda en Listo para facturar.
 
### CU-08 – Registrar entrega
- **Actor:** Depósito, Administración.
- **Precondición:** pedido Facturado.
- **Flujo principal:** el actor registra que el pedido fue entregado → estado **Entregado**.
 
### CU-09 – Cerrar pedido
- **Actor:** Administración.
- **Precondición:** pedido Entregado.
- **Flujo principal:** Administración cierra el ciclo → estado **Cerrado**.
- **Nota:** desde Entregado o Cerrado ya no se anula ni se rechaza; cualquier problema posterior se maneja con "Manejo de Devoluciones" (extensión a futuro).
 
### CU-10 – Agregar comentario de avance
- **Actor:** Depósito, Administración.
- **Flujo principal:** el actor escribe un comentario sobre un pedido en curso → el sistema lo guarda asociado al pedido, con autor y fecha.
 
### CU-11 – Rechazar pedido
- **Actor:** Depósito, Administración.
- **Precondición:** pedido en cualquier estado hasta Listo para facturar inclusive.
- **Flujo principal:** el actor indica el **motivo** (falta de stock o diferencia física) → el sistema pasa el pedido a **Rechazado**, que queda como registro y solo puede pasar a Anulado si no tiene reemplazos.
- **Alternativo:** no se ingresa motivo → el sistema no permite rechazar.
- **Postcondición:** el pedido puede tener uno o más tickets de reemplazo vinculados (CU-12). El stock no se modifica.
 
### CU-12 – Crear ticket de reemplazo
- **Actor:** Vendedor, Administración.
- **Precondición:** pedido en estado Rechazado.
- **Flujo principal:** el actor crea un nuevo pedido a partir del rechazado (por ejemplo, un desglose), partiendo de sus ítems → el sistema crea el ticket nuevo en Creado y lo vincula con el original **en ambos sentidos**.
- **Regla:** las cantidades y el aviso de stock siguen las mismas reglas que en CU-02.
- **Variante:** un mismo pedido rechazado puede tener varios reemplazos.
 
### CU-13 – Anular pedido
- **Actor:** Administración (único rol autorizado).
- **Precondición:** pedido entre Creado y Facturado inclusive, o pedido Rechazado **sin** reemplazos.
- **Flujo principal:** Administración indica el **motivo** obligatorio → el sistema pasa el pedido a **Anulado**.
- **Variante:** si el pedido estaba Facturado, el sistema **reintegra el stock automáticamente** y lo registra como movimiento `reintegro_anulacion`. En los demás casos el stock no cambia.
- **Regla (pedido Facturado):** Majito anula el pedido, pero no la factura. La nota de crédito la emite Administración por separado, en Tango. Si la mercadería ya salió a reparto, se espera a que vuelva al depósito antes de emitir la nota de crédito y anular el pedido en Majito; como el sistema no tiene un estado de reparto, Administración verifica esta condición antes de anular.
- **Alternativo:** pedido Entregado o Cerrado, o Rechazado con reemplazos → el sistema no permite anular.
 
### CU-14 – Consultar catálogo y stock
- **Actor:** todos los roles.
- **Flujo principal:** el actor busca o lista productos (por código o nombre) y ve su información, su unidad y su stock disponible.
- **Regla:** Vendedor y Administración ven el precio de venta; Depósito no ve precios.
- **Regla:** el precio de costo no se muestra en esta consulta; solo Administración lo ve, en los paneles de CU-21.
 
### CU-15 – Ver movimientos de stock
- **Actor:** Administración.
- **Flujo principal:** Administración abre el historial de movimientos (cargas iniciales, ingresos y bajas manuales, descuentos por facturación y reintegros por anulación) → el sistema los lista del más reciente al más antiguo, con fecha, producto, tipo, cantidad con su unidad, nombre del responsable, comprobante, motivo y, cuando corresponde, el pedido asociado.
- **Variante:** Administración filtra por producto, por tipo o por rango de fechas. Desde el Inventario puede abrir directamente los movimientos de un producto.
 
### CU-16 – Ajustar stock manualmente
- **Actor:** Administración.
- **Flujo principal:** Administración elige un producto, indica si es un ingreso de mercadería o una baja (rotura, pérdida, diferencia de recuento), la cantidad y el motivo → el sistema actualiza el stock y registra el movimiento `ajuste_manual` con el usuario y la fecha.
- **Regla:** un ingreso de mercadería requiere el número de comprobante (factura o remito de compra). En una baja es opcional.
- **Regla:** la cantidad respeta la unidad del producto (hasta 2 decimales en m², enteros en piezas).
- **Alternativo:** falta el motivo, o el comprobante en un ingreso → el sistema no registra el ajuste.
- **Alternativo:** el ajuste dejaría el stock negativo → el sistema no lo permite.
 
### CU-17 – Gestionar usuarios
- **Actor:** Administración.
- **Flujo principal:** Administración da de alta un usuario con nombre, email, contraseña y rol (Vendedor, Depósito o Administración), o lo inactiva o reactiva.
- **Alternativo:** el email ya está registrado → el sistema no crea el usuario e informa el motivo.
- **Regla:** un usuario inactivo no puede iniciar sesión ni operar. Administración no puede inactivar su propio usuario.
 
### CU-18 – Gestionar precios y estado de los productos
- **Actor:** Administración.
- **Flujo principal:** Administración carga o edita el precio de venta y el precio de costo de un producto desde el catálogo → el sistema los guarda y recalcula el margen.
- **Variante:** Administración inactiva un producto (deja de poder pedirse, pero conserva su stock y su historial) o lo vuelve a activar, desde el inventario.
- **Variante:** Administración da de alta un producto nuevo con código, nombre, unidad y precios opcionales; nace con stock 0, y el stock se carga con un ingreso con comprobante (CU-16). Si el código ya existe, el sistema no lo crea.
- **Regla:** solo Administración puede modificar precios y el estado de los productos. El precio final de cada operación, con descuentos o promociones, lo define la facturación, fuera de Majito.
- **Alternativo:** un precio no numérico o negativo → el sistema no lo guarda.
 
### CU-19 – Consultar pedido e historial
- **Actor:** todos los roles.
- **Flujo principal:** el actor abre un pedido y ve sus datos, su estado actual y el historial completo de cambios (quién, cuándo, qué, y motivo cuando corresponde).
 
### CU-20 – Importar catálogo y stock inicial desde Tango
- **Actor:** Administración.
- **Precondición:** Administración tiene la planilla de stock exportada de Tango en Excel (.xls o .xlsx), con las columnas COD_ART, DES_ART, UNIDAD y EN_STOCK, y opcionalmente PRECIO y COSTO.
- **Flujo principal:** Administración elige la planilla → el sistema la lee y muestra cuántos productos encontró → Administración pide la simulación → el sistema informa, fila por fila, qué productos crearía, cuáles actualizaría, cuánto stock cargaría y qué filas tienen errores, sin guardar nada → Administración confirma → el sistema crea los productos nuevos, actualiza los existentes y registra la carga inicial de cada uno como movimiento `migracion_inicial`.
- **Regla:** el código de Tango es la clave. Un producto que ya tiene carga inicial actualiza sus datos (nombre, unidad y precios), pero no vuelve a cargar stock; por eso la importación se puede repetir sin duplicar stock.
- **Alternativo:** a la planilla le faltan columnas obligatorias, o tiene más de un depósito → el sistema no la procesa e informa el motivo.
- **Alternativo:** una fila tiene un error (código o descripción vacíos, unidad desconocida, stock negativo o con decimales en piezas, código repetido) → esa fila no se importa y el informe indica el motivo; el resto se importa normalmente.
 
### CU-21 – Consultar paneles de inventario y catálogo
- **Actor:** Administración.
- **Flujo principal:** Administración abre el panel de inventario (stock, situación del stock, costo unitario y valor al costo) o el de catálogo (precio de venta, precio de costo y margen) → el sistema muestra los productos con esos datos, con búsqueda y filtros.
- **Alternativo:** un producto sin precio cargado → el panel indica que no hay dato y permite filtrar los pendientes de precio.
- **Regla:** el precio de costo es visible solo para Administración. Vendedor y Depósito consultan el catálogo y el stock con CU-14, sin ese dato. Los paneles son informativos: los descuentos se aplican en Tango al facturar.

### CU-22 – Consultar panel de resumen
- **Actor:** Administración.
- **Flujo principal:** Administración inicia sesión → el sistema muestra el panel de resumen con sus pedidos pendientes por estado, los pedidos demorados (en curso y sin cambios hace más de 3 días), la situación del stock, los pedidos facturados en el mes y los últimos movimientos → Administración elige un indicador y el sistema abre la pantalla correspondiente (por ejemplo, Pedidos filtrado por estado, o el detalle de un pedido demorado).
- **Regla:** el panel se actualiza solo cada 20 segundos. Vendedor y Depósito no lo ven: al iniciar sesión entran a Pedidos.
- **Regla:** el panel no muestra montos de ventas, porque los precios finales y los descuentos se aplican en la facturación, fuera de Majito.
 
## 4. Historias de usuario
 
Formato: **Como** [rol] **quiero** [acción] **para** [beneficio]. Cada historia incluye criterios de aceptación.
 
### Pedidos
 
**HU-01 – Cargar un pedido** (CU-02)
Como **vendedor** quiero cargar un pedido desde mi tablet durante la visita para que no se pierdan detalles en papel o WhatsApp.
- El nombre, el código y la unidad del producto se toman del catálogo al crear el pedido.
- Veo el stock de cada producto al elegirlo, y un aviso si pido más de lo disponible.
- En los productos en m² puedo pedir con decimales (por ejemplo, 1,22 m²).
- Puedo agregar una nota libre.
- El pedido queda en estado Creado con mi usuario y la fecha en el historial.
 
**HU-02 – Corregir un pedido antes de que se procese** (CU-03)
Como **vendedor** quiero editar mi pedido mientras está en Creado para corregir errores antes de que avance.
- Puedo editar solo si el estado es Creado.
- Si ya avanzó, el sistema me lo impide.
 
**HU-03 – Revisar stock y precio** (CU-04)
Como **administración** quiero confirmar stock, precio y cantidades antes de mandar el pedido a preparación para no prometer lo que no hay.
- Puedo pasar el pedido de Creado a En Revisión.
- Si el stock no alcanza, puedo rechazarlo con motivo.
 
**HU-04 – Preparar un pedido** (CU-05, CU-06, CU-10)
Como **depósito** quiero ver los pedidos a preparar y actualizar su estado para que Administración sepa en qué punto está cada uno.
- Puedo pasar de En Revisión a En preparación, y de ahí a Listo para facturar.
- Puedo agregar comentarios de avance.
- No puedo modificar cliente, producto ni cantidad.
 
**HU-05 – Avisar una diferencia física** (CU-11)
Como **depósito** quiero rechazar un pedido cuando lo que hay no coincide con lo cargado para evitar facturar algo incorrecto.
- Puedo rechazar hasta Listo para facturar inclusive.
- El motivo es obligatorio.
 
**HU-06 – Facturar** (CU-07)
Como **administración** quiero marcar un pedido como Facturado para que el stock se descuente solo.
- Solo puedo facturar pedidos en Listo para facturar.
- Al facturar, el stock se descuenta automáticamente y queda un movimiento registrado.
- Si algún producto no tiene stock suficiente, el sistema no factura e indica cuál falta.
 
**HU-07 – Seguir el pedido hasta el final** (CU-08, CU-09)
Como **depósito** quiero registrar la entrega, y como **administración** quiero cerrar el pedido, para dejar completo el ciclo.
- Facturado → Entregado lo puedo hacer como depósito o administración.
- Entregado → Cerrado solo lo hace administración.
 
**HU-08 – Reingresar un pedido rechazado** (CU-12)
Como **vendedor** quiero crear un pedido de reemplazo a partir de uno rechazado para que el cliente pueda recibir lo que sí se puede cumplir.
- El reemplazo parte de los ítems del pedido rechazado, que puedo ajustar.
- El nuevo ticket queda vinculado con el original en ambos sentidos.
- Un pedido rechazado puede tener varios reemplazos.
 
**HU-09 – Anular un pedido** (CU-13)
Como **administración** quiero anular un pedido por una excepción para que no quede activo algo que ya no corresponde.
- Solo administración puede anular.
- El motivo es obligatorio.
- Si el pedido estaba Facturado, el stock se reintegra automáticamente.
- Si estaba Facturado, la nota de crédito la emito aparte en Tango: Majito no anula la factura.
- Si la mercadería ya salió a reparto, espero a que vuelva al depósito antes de emitir la nota de crédito y anular en Majito.
- No puedo anular pedidos Entregados o Cerrados, ni Rechazados con reemplazos.
 
**HU-10 – Ver la trazabilidad** (CU-19)
Como **usuario del sistema** quiero ver el historial completo de un pedido para saber quién hizo qué y cuándo.
- Cada cambio de estado muestra usuario, fecha y, si corresponde, motivo.
 
### Stock, precios y usuarios
 
**HU-11 – Consultar stock** (CU-14)
Como **vendedor** quiero consultar el catálogo y el stock desde la tablet para saber qué puedo ofrecer al cliente.
- Veo los productos, su unidad y su stock disponible.
 
**HU-12 – Controlar los movimientos de stock** (CU-15, CU-16)
Como **administración** quiero ver los movimientos y hacer ajustes manuales para mantener el stock correcto y poder justificar cada cambio.
- Veo cada movimiento con fecha, producto, cantidad, responsable, comprobante y motivo, y puedo filtrarlos por producto, tipo y fechas.
- Un ingreso de mercadería requiere el número de factura o remito de compra.
- Todo ajuste manual requiere motivo y queda registrado.
 
**HU-13 – Mantener los precios y el estado de los productos** (CU-18)
Como **administración** quiero cargar y editar los precios de catálogo, y activar o inactivar productos, para tener un catálogo de referencia actualizado.
- Solo administración puede modificar precios y el estado de los productos.
- Veo el margen de cada producto al cargar su costo.
- Un producto inactivo no se puede pedir, pero conserva su historial.
- Los descuentos y promociones no se cargan en Majito: se aplican en la facturación.
 
**HU-14 – Administrar usuarios** (CU-17)
Como **administración** quiero dar de alta e inactivar usuarios con su rol para controlar quién accede al sistema.
- Cada usuario tiene uno de los 3 roles.
- Un usuario inactivo no puede iniciar sesión.
 
**HU-15 – Entrar al sistema** (CU-01)
Como **usuario** quiero iniciar sesión para ver solo lo que corresponde a mi rol.
- Con credenciales válidas ingreso y veo solo las pantallas y acciones de mi rol.
- Con credenciales inválidas, o si mi usuario está inactivo, el sistema no me deja entrar y me muestra un mensaje.
 
**HU-16 – Migrar el stock desde Tango** (CU-20)
Como **administración** quiero importar la planilla de stock de Tango para arrancar con Majito sin cargar los productos uno por uno.
- Antes de guardar, veo una simulación con lo que se va a crear, actualizar y rechazar, fila por fila.
- Las filas con error no se importan, y el informe me dice por qué.
- Si vuelvo a importar la planilla, se actualizan los datos pero el stock no se duplica.

**HU-17 – Ver lo pendiente al entrar** (CU-22)
Como **administración** quiero ver al iniciar sesión un resumen de lo que tengo pendiente para saber por dónde empezar sin revisar cada pantalla.
- Veo cuántos pedidos esperan una acción mía, y cada número me lleva al listado filtrado.
- Veo los pedidos que no avanzan hace más de 3 días.
- Veo los productos sin stock, con stock bajo o sin precio.
 
## 5. Decisiones de diseño
 
1. **Precio.** El precio es el de catálogo (campo `precio` del producto) y solo Administración lo modifica. El pedido no guarda ni permite modificar precios por ítem. Los descuentos y precios promocionales se aplican en la facturación, fuera del alcance de Majito.
2. **Edición del Vendedor.** El Vendedor solo puede modificar un pedido mientras está en "Creado".
3. **Consulta de pedidos (CU-19).** Todos los roles pueden consultar pedidos e historial.
4. **Edición de Administración.** Administración puede modificar un pedido hasta Listo para facturar inclusive; una vez facturado, la corrección es anular y crear un pedido nuevo.
5. **Importación repetible.** La importación desde Tango sirve para la migración inicial: carga el stock una sola vez por producto. Después de la migración, el stock solo cambia por facturaciones, anulaciones y ajustes manuales en Majito.
 