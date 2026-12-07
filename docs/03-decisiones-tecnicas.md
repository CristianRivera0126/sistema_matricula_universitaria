# Decisiones técnicas

**Sistema Integral de Matrícula Universitaria** · Hito 1

**Equipo:** Magnifico · **Integrantes:** Cristian David Rivera Cáceres (cuenta 20191004778), Dennis Joseth Flores Herrera (cuenta 20221002309) y Victor Andres Galves (cuenta 20211023212) · **Versión 2** · **Fecha:** 6 de diciembre de 2026

Este documento reúne las decisiones técnicas del proyecto. Las marcadas como **Propuesta** deben ser confirmadas por los tres integrantes; las demás ya están aplicadas en el repositorio.

## 1. Tecnologías

| Capa | Tecnología | Versión | Estado |
| --- | --- | --- | --- |
| Entorno de ejecución | Node.js (LTS) | 24.x | Aplicada |
| Servidor web | Express | 5.3.x | Aplicada |
| Base de datos | MongoDB (instalación local) | 9.0.x | Aplicada |
| Acceso a datos | Mongoose | 9.12.x | Aplicada |
| Variables de entorno | dotenv | 18.x | Aplicada |
| Contraseñas | bcryptjs | 3.x | Aplicada (instalada) |
| Sesión | jsonwebtoken (JWT) | 9.x | Aplicada (instalada) |
| Comunicación entre orígenes | cors | 2.x | Aplicada (instalada) |
| Desarrollo | nodemon | 3.x | Aplicada |
| Frontend | HTML5, CSS3, Bootstrap 5 y JavaScript | — | Aplicada |
| Pruebas de la API | Postman | — | Aplicada |
| Control de versiones | Git y GitHub (repositorio privado) | — | Aplicada |

Se usa `bcryptjs` en lugar de `bcrypt` porque se instala en Windows sin compilar módulos nativos. Las mismas versiones de Express, Mongoose, dotenv y nodemon son las usadas en los ejemplos de clase.

## 2. Estructura del backend

Se organiza por capas, dentro de `backend/src`:

| Carpeta | Contenido |
| --- | --- |
| `config` | Conexión a MongoDB |
| `models` | Un modelo de Mongoose por colección (8) |
| `routes` | Definición de las URL y los middlewares de cada grupo de rutas |
| `controllers` | Reciben la petición, llaman al servicio y responden |
| `services` | Lógica de negocio y consultas a la base de datos |
| `middlewares` | Autenticación, roles y utilidades comunes |
| `scripts` | `initDb` (colecciones e índices) y el seed |

Convenciones, alineadas con el ejemplo del ingeniero:

- Archivos por funcionalidad: `modulo.controller.js`, `modulo.service.js` y `modulo.routes.js`.
- Funciones, comentarios y mensajes en **español** (`obtenerSecciones`, `confirmarMatricula`). Los nombres de los modelos, colecciones y campos están en inglés.
- Modelos en singular y con mayúscula inicial (`Section.js`), con la colección indicada explícitamente.
- Los controladores no consultan la base de datos; los servicios no conocen `req` ni `res`.
- El servidor se divide en `app.js` (configuración de Express) y `server.js` (conexión a MongoDB y arranque).

## 3. Módulos del backend

| Módulo | Función | Requisitos |
| --- | --- | --- |
| `auth` | Inicio de sesión, perfil, cambio de contraseña y creación de usuarios (solo administrador) | RF-01 a RF-03 |
| `catalog` | Consultar asignaturas, secciones, carreras y docentes | RF-04, RF-05 |
| `enrollments` | Selección, confirmación, consulta de matrícula y retiro | RF-06, RF-07, RF-09, RF-10, RF-13 |
| `receipts` | Comprobante de matrícula | RF-08, RF-11 |
| `history` | Historial de movimientos | RF-14 |
| `periods` | Período activo y su configuración | RF-07, RF-10 |
| `admin` | CRUD de asignaturas y secciones, período, consulta de estudiantes y matrículas, y reportes | RF-12 |
| `rules` | Servicio con las reglas de negocio (sin ruta ni controlador) | RF-07, RF-10, RF-13 |

### 3.1 Endpoints del módulo `admin`

Todos exigen token y rol `admin` (`autenticar` y `requerirRol("admin")`). Sin token responden 401; con un estudiante, 403.

| Método y ruta | Función |
| --- | --- |
| GET, POST `/api/admin/subjects` | Listar y crear asignaturas |
| PUT, DELETE `/api/admin/subjects/:id` | Editar y desactivar una asignatura |
| GET, POST `/api/admin/sections` | Listar y crear secciones (cuerpo: `subjectId`, `teacherId`, `sectionCode`, `classroom`, `capacity`, `schedule`) |
| PUT, DELETE `/api/admin/sections/:id` | Editar (incluido el cupo) y desactivar una sección |
| GET `/api/admin/periods` | Listar períodos |
| PUT `/api/admin/periods/:id/status` | Abrir o cerrar el período (cuerpo: `status` con `open` o `closed`) |
| GET `/api/admin/students?q=` | Listar estudiantes, con búsqueda por texto |
| GET `/api/admin/enrollments` | Matrículas del período |
| GET `/api/admin/reports/occupancy` | Reporte de ocupación de cupos |

La documentación completa de cada endpoint está en `06-documentacion-api.md`.

Rutas de `auth`: `POST /api/auth/login` (pública), `POST /api/auth/registro` (token y rol `admin`), `GET` y `PUT /api/auth/perfil` y `PUT /api/auth/password` (cualquier usuario con sesión).

## 4. Autenticación y seguridad

- **Contraseñas:** se guardan solo como hash con `bcryptjs`; el campo `passwordHash` nunca se devuelve en la API.
- **Sesión:** al iniciar sesión el servidor emite un token JWT que el frontend envía en la cabecera `Authorization` con el formato `Bearer <token>`. La duración se define en `JWT_EXPIRES_IN` (propuesta: 1 día).
- **Roles:** `student` y `admin`. Un middleware verifica el token y otro verifica el rol permitido en cada ruta.
- **Rutas públicas:** `/api/health`, inicio de sesión y la lista de carreras (`/api/catalog/careers`). El registro **no es público**: solo el administrador crea usuarios. El resto exige token. Por eso la verificación se aplica **por grupo de rutas** y no a todo `/api` a la vez.
- **Validación en servidor:** nunca se confía en las validaciones del navegador.

## 5. Formato de respuestas y códigos HTTP

Formato de las respuestas JSON (aplicado en `app.js`, con las claves `ok` y `mensaje`):

| Clave | Uso |
| --- | --- |
| `ok` | `true` o `false` |
| `mensaje` | Texto breve en español |
| `datos` | El resultado, cuando lo hay |
| `total` | Cantidad de elementos en las listas |
| `error` | Detalle técnico del error, cuando aplica |

Códigos HTTP:

| Código | Cuándo |
| --- | --- |
| 200 | Consulta o actualización correcta |
| 201 | Recurso creado |
| 400 | Datos con formato inválido |
| 401 | Sin sesión o token inválido |
| 403 | Sesión válida, pero sin permiso para esa ruta |
| 404 | Recurso no encontrado |
| 409 | Se viola una regla de negocio o hay un duplicado |
| 500 | Error inesperado del servidor |

Los controladores usan `try/catch`, como en el ejemplo del ingeniero, y devuelven el código que indique el error del servicio (`status`), o 500 si no lo trae.

## 6. Datos

- **Una sola base**, llamada `matricula`, con 8 colecciones. El detalle está en `02-modelo-datos.md`.
- **Actualizaciones:** siempre con `new: true` y `runValidators: true`.
- **Cupos:** el descuento es una operación atómica sobre la sección, con compensación si un paso posterior falla. No se usan transacciones porque requieren un conjunto de réplicas.
- **Identificadores:** se usa el `_id` de MongoDB. Las fechas se guardan en UTC.
- **Scripts:** `npm run db:init` crea colecciones e índices; el seed (`npm run seed`) carga los datos de demostración.

## 7. Frontend

- HTML5, CSS3 y **Bootstrap 5**, con enfoque mobile-first y adaptación a tablet y escritorio.
- JavaScript sin frameworks, con `fetch` y `async/await`. Un **módulo de comunicación con la API** concentra las llamadas, el envío del token y el manejo de errores.
- **Propuesta:** el servidor Express entrega también la carpeta `frontend` como archivos estáticos. Así se ejecuta con un solo comando y se evitan problemas de CORS. Se conserva `cors` para el desarrollo.
- El menú cambia según el rol (estudiante o administrador). Las pantallas privadas verifican la sesión y las de administración verifican además el rol; tras iniciar sesión, cada rol va a su página inicial.
- Los archivos del frontend usan guion medio (`mi-matricula.html`), no guion bajo, para que coincidan con los enlaces del menú.
- Todo botón visible debe realizar la acción que anuncia. Los gestos del diseño móvil (deslizar para confirmar o para retirar) tendrán siempre una alternativa con botón.

## 8. Variables de entorno

| Variable | Uso | Valor de ejemplo |
| --- | --- | --- |
| `PORT` | Puerto del servidor | 3000 |
| `MONGO_URI` | Conexión a MongoDB | `mongodb://127.0.0.1:27017/matricula` |
| `JWT_SECRET` | Clave para firmar los tokens | Distinta en cada equipo |
| `JWT_EXPIRES_IN` | Duración del token | 1d |

El archivo `.env` **no se sube** a Git; se sube `.env.example`, sin valores reales.

## 9. Trabajo en equipo

- **Ramas:** una por tarjeta, con el formato `feature/h3-tema`. Nadie trabaja directo en `main`.
- **Commits:** pequeños y con mensajes claros, en español.
- **Pull Requests:** cada cambio se revisa por otro integrante antes de unirse a `main`. Se usa el mismo tipo de unión en todos.
- **Tablero:** Trello, con una tarjeta por requisito y por entregable. Una tarjeta pasa a "Hecho" cuando está revisada, probada y documentada.
- **Pruebas:** colección de Postman (ver la sección 11) en `docs/postman`, y la matriz de 13 casos obligatorios. Las carpetas `.postman/` y `postman/` que crea Postman están en `.gitignore` y no se suben.

## 10. Decisiones pendientes

| Tema | Opciones | Estado |
| --- | --- | --- |
| Cómo se entrega el frontend | Express como servidor estático, o servidor aparte | Propuesta: Express |
| Formato de datos en las respuestas | Claves `datos`, `total` y `error` | Aplicado |
| Paginación del catálogo | Con o sin paginación | Pendiente |
| Archivo de entrada del servidor | Mantener `app.js` y `server.js`, o unir en `index.js` como el ejemplo de clase | Consultar al ingeniero |
| Librería de validación | Validaciones propias o `express-validator` | Pendiente |
| Roles que crea el administrador | Solo estudiantes: el servidor asigna siempre el rol `student` | Aplicado |
| Variable de conexión | `MONGO_URI` en el servidor, en `initDb.js` y en el seed | Aplicado |
| Extras de la rúbrica | PDF del comprobante, filtros avanzados, despliegue | Decidir al terminar los obligatorios |

## 11. Pruebas de la API con Postman

La colección **Matrícula Universitaria - API** tiene 84 requests con pruebas automáticas (código de estado, formato de la respuesta y datos clave). Se guarda en `docs/postman/matricula.postman_collection.json`.

| Carpeta | Contenido |
| --- | --- |
| 00 Preparación | Login del administrador y de dos estudiantes; guarda tokens, ids de carrera, docente y secciones |
| 01 Autenticación | Creación de usuarios (solo administrador), login, perfil y casos de error |
| 02 Catálogo | Asignaturas, docentes, período y secciones |
| 03 Matrícula | Selección, confirmación, cupos, créditos, choque de horario, prerrequisitos, asignatura ya aprobada y retiro |
| 04 Administración | Asignaturas, secciones, período y reportes, con los casos 401, 403, 400 y 409 |
| 05 Manual · retiro fuera de fecha | Prueba manual de RN-08: requiere cambiar `withdrawalDeadline` en Compass |

Cómo se ejecuta:

1. Correr `npm run seed` en `backend` y reiniciar el servidor.
2. Ejecutar las carpetas en orden, de la 00 a la 04, porque dependen unas de otras. La 05 no se ejecuta con las demás.
3. Todas las pruebas deben salir en verde. Para repetir una carpeta, volver a correr el seed.
4. Las variables de la colección (`baseUrl`, tokens e ids) se llenan solas con la carpeta 00.