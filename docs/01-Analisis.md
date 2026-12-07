# Documento de análisis

**Sistema Integral de Matrícula Universitaria** · Proyecto integrador de Desarrollo Web

**Equipo:** Magnifico · **Integrantes:** Cristian David Rivera Cáceres (cuenta 20191004778), Dennis Joseth Flores Herrera (cuenta 20221002309) y Victor Andres Galves (cuenta 20211023212) · **Versión 3** · **Fecha:** 6 de diciembre de 2026

## 1. Problema

En muchas instituciones, la matrícula se hace con procesos manuales o con herramientas dispersas. Esto genera filas y trámites presenciales, errores al controlar los cupos de cada sección, choques de horario que se descubren tarde, estudiantes que superan el máximo de créditos permitido y comprobantes que no reflejan el estado real de la matrícula. Además, casi no queda registro de los cambios (matrículas y retiros), lo que dificulta resolver reclamos.

El proyecto propone una aplicación web que simula este proceso de forma integral: el estudiante consulta la oferta, elige sus asignaturas, el sistema valida automáticamente las reglas académicas y, si todo se cumple, registra la matrícula y genera un comprobante. El administrador académico controla la oferta y los cupos.

## 2. Objetivos

### 2.1 Objetivo general

Construir una aplicación web full stack que resuelva el flujo académico de matrícula, aplicando buenas prácticas de interfaz, programación cliente-servidor, persistencia de datos, seguridad básica y validación de reglas de negocio.

### 2.2 Objetivos específicos

- Construir interfaces responsivas con HTML5, CSS3 y Bootstrap 5, con enfoque mobile-first.
- Manipular información en el frontend con JavaScript y consumir la API mediante peticiones asíncronas.
- Diseñar e implementar una API REST con Node.js y Express.
- Modelar y persistir usuarios, asignaturas, docentes, secciones y matrículas en MongoDB.
- Implementar autenticación, autorización por roles y validaciones en cliente y servidor.
- Aplicar las reglas académicas: cupos, créditos máximos, prerrequisitos, choques de horario y retiro de asignaturas.
- Generar un comprobante descargable que refleje el estado real de la matrícula.

## 3. Alcance

### 3.1 Incluye

- Inicio y cierre de sesión, y perfil del usuario (datos personales y cambio de contraseña, con opción de mostrar u ocultar la contraseña).
- Creación de cuentas de usuario por el administrador: no existe registro público.
- Catálogo de asignaturas y secciones con búsqueda y filtros.
- Catálogo de docentes, que se asignan a las secciones (dato de consulta, cargado con el seed).
- Selección provisional y confirmación de matrícula con validación de reglas.
- Consulta de matrícula, retiro de asignaturas y comprobante actualizado.
- Historial de matrículas y retiros.
- Administración de asignaturas y secciones (crear, consultar, actualizar y desactivar), con asignación de docente a cada sección, consulta de estudiantes y matrículas, reporte de ocupación de cupos y apertura o cierre del período de matrícula.
- Un período académico activo y configurable.

### 3.2 No incluye

- Pagos reales ni integración con sistemas institucionales externos.
- Datos personales reales: todos los datos de prueba son ficticios.
- Rol docente con inicio de sesión y funciones propias (opcional según los lineamientos): los docentes existen únicamente como dato de catálogo.
- Gestión de docentes desde la interfaz (crear, editar o desactivar): se cargan con el seed y se consultan con un endpoint de solo lectura.
- Aplicación móvil nativa: se entrega una aplicación web responsive con diseño móvil.

### 3.3 Supuestos y restricciones

- Tecnologías: HTML5, CSS3, Bootstrap 5, JavaScript, Node.js, Express y MongoDB.
- Los datos deben persistir en MongoDB; no se usan arreglos locales ni `localStorage` como fuente de datos.
- El límite de créditos y las fechas de matrícula y retiro son configurables (límite propuesto: 18 créditos).
- Las reglas de negocio se validan en el backend; la validación en el navegador es solo una ayuda.
- Primero se completan los requisitos obligatorios; las funciones extra no los sustituyen.
- Solo el administrador crea cuentas de usuario (observación del ingeniero): el estudiante no puede registrarse por su cuenta.

## 4. Actores

| Actor | Descripción | Responsabilidades principales |
| --- | --- | --- |
| Estudiante | Persona que se matricula en el período activo. | Iniciar sesión; consultar y actualizar su perfil y cambiar su contraseña; consultar la oferta; armar su selección provisional; confirmar matrícula; consultar su matrícula y créditos; retirar asignaturas dentro del plazo; descargar el comprobante; consultar su historial. |
| Administrador académico | Persona que gestiona la oferta y el período. | Iniciar sesión con rol administrativo; crear cuentas de usuario; crear, consultar, actualizar y desactivar asignaturas; crear secciones y asignar docente (elegido de una lista), horario, aula, cupo y créditos; consultar estudiantes, matrículas y ocupación de cupos; activar o cerrar el período de matrícula; consultar reportes básicos. |
| Docente | Persona que dicta una sección. | No es un actor del sistema: no inicia sesión ni realiza acciones. Existe como dato de catálogo asignado a las secciones y se muestra al estudiante en la información de cada sección. |

## 5. Requisitos funcionales

Todos son obligatorios. La última columna indica el hito del tablero de Trello en que se trabajan.

| ID | Nombre | Descripción | Actor | Hito |
| --- | --- | --- | --- | --- |
| RF-01 | Registro | El administrador crea la cuenta del usuario con nombre, apellidos, correo institucional, número de cuenta, carrera y contraseña. Correo y número de cuenta únicos. No existe registro público. | Administrador | H4 |
| RF-02 | Validación de acceso | Iniciar sesión y mostrar mensajes claros ante credenciales incorrectas. | Estudiante, Administrador | H4 |
| RF-03 | Seguridad de sesión | Las rutas privadas requieren autenticación; el backend identifica al usuario y su rol. | Todos | H4 |
| RF-04 | Catálogo académico | Consultar asignaturas y secciones disponibles, con búsqueda por código o nombre y filtros básicos. | Estudiante | H5 |
| RF-05 | Información de sección | Mostrar código, nombre, créditos, docente, horario, aula, cupo máximo y cupos disponibles. | Estudiante | H5 |
| RF-06 | Selección provisional | Seleccionar asignaturas antes de confirmar, con posibilidad de revisarlas y modificarlas. | Estudiante | H5 |
| RF-07 | Confirmación de matrícula | Validar las reglas académicas y registrar la matrícula solo si todas se cumplen. | Estudiante | H5 |
| RF-08 | Comprobante | Generar un comprobante descargable o imprimible con estudiante, período, fecha, código de matrícula, asignaturas, secciones, horarios, créditos y estado. | Estudiante | H6 |
| RF-09 | Consulta de matrícula | Consultar las asignaturas confirmadas y el total de créditos. | Estudiante | H5 |
| RF-10 | Retiro de asignatura | Solicitar el retiro dentro del plazo y si se cumplen las reglas, con confirmación previa. | Estudiante | H5 |
| RF-11 | Actualización de comprobante | Tras un retiro autorizado, el comprobante refleja las asignaturas vigentes y el estado actualizado. | Estudiante | H6 |
| RF-12 | Administración | Gestionar asignaturas y secciones mediante operaciones CRUD, asignando a cada sección un docente elegido de una lista. Consultar estudiantes, matrículas y la ocupación de cupos, y abrir o cerrar el período de matrícula. | Administrador | H6 |
| RF-13 | Control de cupos | No permitir más matriculados que el cupo máximo de una sección. | Sistema | H5 |
| RF-14 | Historial | Conservar un registro de matrículas y retiros para consultar los movimientos del estudiante. | Estudiante | H5 |
| RF-15 | Manejo de errores | Informar errores de validación, conflictos, falta de cupo y fallos de comunicación sin bloquear la interfaz. | Sistema | H5 |

## 6. Requisitos no funcionales

| ID | Requisito | Descripción |
| --- | --- | --- |
| RNF-01 | Diseño responsive | Interfaz con Bootstrap 5 y enfoque mobile-first; adaptación a tablet y escritorio. |
| RNF-02 | Seguridad | Contraseñas con hash, rutas protegidas, autorización por rol y validación de datos en el servidor. |
| RNF-03 | Persistencia | Toda la información se guarda en MongoDB. |
| RNF-04 | Integridad y concurrencia | Las operaciones que afectan cupos evitan sobreasignaciones cuando dos estudiantes piden el último cupo a la vez. |
| RNF-05 | Usabilidad | Mensajes claros, estados de carga y confirmación antes de acciones destructivas. Todo botón visible realiza la acción que anuncia. |
| RNF-06 | Mantenibilidad | Separación en rutas, controladores, servicios y modelos; reglas de negocio centralizadas. |
| RNF-07 | Reproducibilidad | README con instrucciones, archivo `.env.example`, datos de demostración (seed) y credenciales de prueba. |
| RNF-08 | Datos de prueba | Datos ficticios y coherentes; nunca datos personales reales. |

## 7. Reglas de negocio

Se validan en el backend. Las violaciones de reglas se responden con un conflicto (409) y un mensaje claro; los errores de formato, con 400.

| ID | Regla |
| --- | --- |
| RN-01 | Un estudiante no puede matricular dos veces la misma sección en el mismo período. |
| RN-02 | No se puede matricular una sección inactiva ni de un período cerrado. |
| RN-03 | No se puede superar el máximo de créditos permitido (configurable, por ejemplo 18). |
| RN-04 | No se puede matricular una sección sin cupos disponibles. |
| RN-05 | No se permiten choques de horario entre secciones matriculadas (día y hora de inicio y fin). |
| RN-06 | Si la asignatura tiene prerrequisitos, el estudiante debe haberlos aprobado según su historial de prueba. |
| RN-07 | Una sección no puede tener más matriculados que su cupo máximo. |
| RN-08 | El retiro solo se permite hasta la fecha definida por el administrador. |
| RN-09 | Toda matrícula confirmada tiene un identificador único y una fecha de confirmación. |
| RN-10 | El total de créditos y el comprobante se recalculan después de cada cambio. |
| RN-11 | Las operaciones sobre cupos evitan sobreasignaciones por concurrencia. |
| RN-12 | El administrador no elimina físicamente información referenciada por matrículas ni por secciones: la desactiva. |
| RN-13 | No se puede matricular una asignatura que el estudiante ya aprobó. |

Parámetros configurables: máximo de créditos, fechas de matrícula y retiro, y estado abierto o cerrado del período.

## 8. Flujos principales

### 8.1 Matrícula (flujo principal)

1. El estudiante inicia sesión.
2. Explora la oferta y selecciona secciones; el sistema muestra cupos, docente, horarios y créditos.
3. Revisa su selección provisional y el sistema le indica conflictos (choques, créditos, cupos).
4. Confirma la matrícula.
5. El backend valida todas las reglas y, si se cumplen, registra la matrícula, descuenta cupos y guarda el evento en el historial.
6. El estudiante consulta su matrícula y descarga el comprobante.

### 8.2 Flujos alternos

- **Sección sin cupo:** el sistema rechaza la operación y no modifica la matrícula.
- **Choque de horario o créditos excedidos:** el sistema rechaza e indica la causa.
- **Asignatura ya aprobada:** el sistema rechaza la selección (409) e indica la asignatura (RN-13).
- **Retiro:** si está dentro del plazo y el estudiante lo confirma, se actualizan matrícula, créditos, cupos, historial y comprobante; si está fuera del plazo, se rechaza.
- **Falla de comunicación con la API:** la interfaz informa el error y permite reintentar.

### 8.3 Administración

1. El administrador inicia sesión y entra a su pantalla inicial, con el menú de administración.
2. Crea las cuentas de los estudiantes (pantalla Crear usuario).
3. Prepara la oferta: crea o edita asignaturas y secciones del período abierto, eligiendo el docente de una lista. Al crear una sección, los cupos libres son iguales al cupo máximo; al editar el cupo, los libres se recalculan y no se puede bajar de la cantidad de matriculados.
4. Consulta estudiantes, matrículas y el reporte de ocupación de cupos.
5. Cierra el período cuando termina la matrícula: mientras está cerrado, las rutas del estudiante responden 409. Puede reabrirlo.

## 9. Pantallas y requisitos que cubren

Los mockups móviles están en Figma: https://www.figma.com/design/iN0gilIMjohzSqTC51C2yv

| Pantalla | Requisitos |
| --- | --- |
| Inicio de sesión | RF-02, RF-03 |
| Crear usuario (solo administrador) | RF-01 |
| Inicio | RF-09 (resumen de créditos y clases) |
| Explorar | RF-04, RF-05 |
| Selección provisional | RF-06 |
| Confirmación | RF-07, RF-13 |
| Mi matrícula | RF-09, RF-10 |
| Comprobante | RF-08, RF-11 |
| Historial | RF-14 |
| Mi perfil | Perfil del usuario y cambio de contraseña |
| Administración · Asignaturas | RF-12 |
| Administración · Secciones | RF-12, RF-13 |
| Administración · Período y reportes | RF-12 y reportes básicos |

## 10. Entidades principales

El detalle de campos y relaciones está en el documento del modelo de datos (`02-modelo-datos.md`).

- **users:** estudiantes y administradores, con rol y credenciales.
- **careers:** carreras disponibles.
- **subjects:** asignaturas, con créditos y prerrequisitos.
- **periods:** períodos académicos, con fechas y estado.
- **teachers:** docentes, como dato de catálogo asignado a las secciones.
- **sections:** secciones ofertadas, con docente, horario, aula y cupos.
- **enrollments:** matrículas por estudiante y período.
- **enrollmentEvents:** historial de matrículas y retiros.

## 11. Riesgos y mitigación

| Riesgo | Mitigación |
| --- | --- |
| Sobreasignación de cupos por solicitudes simultáneas | Actualización atómica del cupo en MongoDB y prueba específica. |
| Detección de choques de horario más compleja de lo esperado | Guardar días y horas de forma normalizada (día, inicio y fin) desde el modelo de datos. |
| Tiempo limitado del equipo | Priorizar los requisitos obligatorios y dejar las funciones extra para el final. |
| Gestos móviles del diseño difíciles de implementar en web | Ofrecer siempre una alternativa con botones y decidir en la revisión de diseño. |
| Cambios de reglas por parte del docente de la clase | Mantener las reglas centralizadas y configurables. |
| Cambio de requisito: solo el administrador crea usuarios | La ruta de registro del backend exige token y rol administrador, se retiró el enlace de registro del inicio de sesión y se agregó la pantalla Crear usuario. |

## 12. Pendientes por confirmar con el ingeniero

- Ninguno por ahora. El administrador crea solo cuentas de estudiante: el servidor asigna siempre el rol `student`.

## 13. Cambios de la versión 3

- Datos del equipo en el encabezado.
- El registro pasa a ser una función del administrador (RF-01) y se retira el registro público.
- Nueva regla RN-13 (asignatura ya aprobada).
- RF-12 ampliado: consulta de estudiantes y matrículas, reporte de ocupación y apertura o cierre del período.
- Pantallas de administración, Mi perfil con cambio de contraseña y flujo 8.3 del administrador.
