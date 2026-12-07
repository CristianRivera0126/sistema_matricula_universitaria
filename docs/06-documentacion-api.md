# Documentación de la API

**Sistema Integral de Matrícula Universitaria** · API REST (Node.js, Express y MongoDB)

**Equipo:** Magnifico · **Integrantes:** Cristian David Rivera Cáceres (cuenta 20191004778), Dennis Joseth Flores Herrera (cuenta 20221002309) y Victor Andres Galves (cuenta 20211023212) · **Versión 1** · **Fecha:** 6 de diciembre de 2026

## 1. Información general

| Dato | Valor |
| --- | --- |
| URL base | `http://localhost:3000/api` |
| Formato | JSON (cabecera `Content-Type: application/json`) |
| Autenticación | Token JWT en la cabecera `Authorization: Bearer <token>` |
| Duración del token | La define `JWT_EXPIRES_IN` (por defecto 1 día) |
| Roles | `student` y `admin` |
| Comprobación de estado | `GET /api/health` (pública) |

### 1.1 Formato de las respuestas

Respuesta correcta:

```json
{ "ok": true, "mensaje": "Texto breve", "datos": { }, "total": 3 }
```

- `datos` aparece cuando hay un resultado, y `total` solo cuando `datos` es una lista.

Respuesta con error:

```json
{ "ok": false, "mensaje": "Texto que explica el problema", "error": ["detalle opcional"] }
```

- `error` es opcional: trae, por ejemplo, la lista de campos que faltan o la lista de conflictos de una matrícula.

### 1.2 Códigos HTTP

| Código | Cuándo ocurre |
| --- | --- |
| 200 | Consulta o actualización correcta |
| 201 | Recurso creado |
| 400 | Datos con formato inválido o campos obligatorios faltantes |
| 401 | Sin token, token inválido o sesión vencida |
| 403 | Sesión válida, pero el rol no tiene permiso para esa ruta |
| 404 | Recurso no encontrado |
| 409 | Se incumple una regla de negocio o el dato ya existe |
| 500 | Error inesperado del servidor |

### 1.3 Errores comunes a todas las rutas protegidas

| Código | Mensaje |
| --- | --- |
| 401 | Debes iniciar sesión (sin cabecera `Authorization` válida) |
| 401 | Tu sesión expiró, inicia sesión de nuevo |
| 401 | Sesión inválida (token alterado, o usuario inexistente o inactivo) |
| 403 | No tienes permiso para realizar esta acción |
| 400 | El cuerpo de la petición no es un JSON válido |
| 404 | Ruta no encontrada |

Los identificadores con formato inválido responden 400, y los valores repetidos en campos únicos responden 409 (`Ya existe un registro con ese valor`).

## 2. Resumen de endpoints

| Método | Ruta | Acceso |
| --- | --- | --- |
| POST | `/auth/login` | Público |
| POST | `/auth/registro` | Administrador |
| GET, PUT | `/auth/perfil` | Con sesión |
| PUT | `/auth/password` | Con sesión |
| GET | `/catalog/careers` | Público |
| GET | `/catalog/subjects`, `/catalog/subjects/:id` | Con sesión |
| GET | `/catalog/teachers` | Con sesión |
| GET | `/catalog/periods/current` | Con sesión |
| GET | `/catalog/sections` | Con sesión |
| GET | `/enrollments/me`, `/enrollments/history` | Estudiante |
| POST | `/enrollments/selection` | Estudiante |
| GET | `/enrollments/selection/check` | Estudiante |
| DELETE | `/enrollments/selection/:sectionId` | Estudiante |
| POST | `/enrollments/confirm` | Estudiante |
| POST | `/enrollments/withdraw` | Estudiante |
| GET, POST | `/admin/subjects` | Administrador |
| PUT, DELETE | `/admin/subjects/:id` | Administrador |
| GET, POST | `/admin/sections` | Administrador |
| PUT, DELETE | `/admin/sections/:id` | Administrador |
| GET | `/admin/periods` | Administrador |
| PUT | `/admin/periods/:id/status` | Administrador |
| GET | `/admin/students` | Administrador |
| GET | `/admin/enrollments` | Administrador |
| GET | `/admin/reports/occupancy` | Administrador |

## 3. Autenticación (`/auth`)

### POST `/auth/login`
Inicia sesión. Acceso: público.

Cuerpo:
```json
{ "email": "ana.martinez@universidad.edu", "password": "Estudiante123!" }
```

Respuesta 200:
```json
{
  "ok": true,
  "mensaje": "...",
  "datos": { "token": "<jwt>", "usuario": { "_id": "...", "firstName": "Ana", "lastName": "Martínez", "email": "...", "role": "student" } }
}
```

Errores: 400 `Debes enviar el correo y la contraseña`; 401 `Correo o contraseña incorrectos` (mismo mensaje para correo inexistente, usuario inactivo o contraseña errónea).

### POST `/auth/registro`
Crea la cuenta de un estudiante. Acceso: administrador. No existe registro público, y el servidor asigna siempre el rol `student`.

Cuerpo (todos los campos son obligatorios y de tipo texto):

| Campo | Regla |
| --- | --- |
| `firstName`, `lastName` | Texto no vacío |
| `email` | Formato de correo válido; se guarda en minúsculas |
| `accountNumber` | Único |
| `careerId` | Id de una carrera activa (se obtiene de `GET /catalog/careers`) |
| `password` | Mínimo 8 caracteres, con letras y números |

Respuesta 201: el usuario creado, sin el hash de la contraseña.

Errores: 400 `Faltan campos obligatorios` (con la lista en `error`), `El correo no tiene un formato válido`, `La contraseña debe tener al menos 8 caracteres, con letras y números`, `La carrera seleccionada no es válida` o `no existe`; 401; 403; 409 `Este correo ya está registrado` o `Este número de cuenta ya está registrado`.

### GET `/auth/perfil`
Devuelve los datos del usuario con sesión, con la carrera (`name` y `code`). Errores: 401, 404.

### PUT `/auth/perfil`
Actualiza solo `firstName`, `lastName` y `phone` (se envía al menos uno).

Errores: 400 `El campo firstName no puede estar vacío` (o `lastName`), `El teléfono debe ser texto`, `No enviaste ningún dato para actualizar`.

### PUT `/auth/password`
Cambia la contraseña del usuario con sesión.

Cuerpo:
```json
{ "currentPassword": "Estudiante123!", "newPassword": "NuevaClave456" }
```

Respuesta 200 sin `datos`. Errores 400: `Debes enviar la contraseña actual y la nueva`, la regla de la contraseña, `La nueva contraseña debe ser diferente a la actual` y `La contraseña actual es incorrecta` (se usa 400 y no 401 para que el frontend no cierre la sesión).

## 4. Catálogo (`/catalog`)

| Ruta | Acceso | Descripción |
| --- | --- | --- |
| GET `/catalog/careers` | Público | Carreras activas (la usa el formulario de crear usuario) |
| GET `/catalog/subjects` | Con sesión | Asignaturas activas. Filtros: `q` (código o nombre) y `careerId`. Para un estudiante, si no se envía `careerId`, se filtra por su carrera |
| GET `/catalog/subjects/:id` | Con sesión | Detalle de una asignatura. Errores: 400 `El identificador de la asignatura no es válido`, 404 `Asignatura no encontrada` |
| GET `/catalog/teachers` | Con sesión | Docentes activos |
| GET `/catalog/periods/current` | Con sesión | Período abierto. Error: 404 `No hay un período de matrícula abierto` |
| GET `/catalog/sections` | Con sesión | Secciones activas del período abierto. Filtro: `subjectId`. Error: 400 `La asignatura indicada no es válida` |

Las respuestas de lista incluyen `total`.

## 5. Matrícula (`/enrollments`)

Todas las rutas exigen sesión con rol `student`; un administrador recibe 403. Mientras el período está cerrado responden 409 `El período de matrícula está cerrado`.

### GET `/enrollments/me`
Matrícula del estudiante en el período abierto.

Respuesta 200:
```json
{
  "datos": {
    "periodo": { "_id": "...", "name": "II período 2026", "maxCredits": 18, "enrollmentEnd": "...", "withdrawalDeadline": "..." },
    "matricula": { "code": "MAT-2026-000124", "totalCredits": 4, "items": [ { "sectionId": {}, "subjectId": {}, "credits": 4, "status": "confirmed" } ] }
  }
}
```
`matricula` es `null` si el estudiante todavía no tiene selección. Los estados de cada item son `selected`, `confirmed` y `withdrawn`. Esta respuesta es la base del comprobante.

### GET `/enrollments/history`
Historial de matrículas y retiros del estudiante, del más reciente al más antiguo. Cada evento trae `type` (`ENROLLED` o `WITHDRAWN`), `creditsDelta`, `occurredAt`, la asignatura (`code` y `name`), la sección (`sectionCode`) y el período (`name`).

### POST `/enrollments/selection`
Agrega una sección a la selección provisional. No reserva cupo.

Cuerpo: `{ "sectionId": "<id de la sección>" }`

Respuesta 201: la matrícula actualizada (misma forma que `/enrollments/me`).

Errores: 400 `El identificador de la sección no es válido`; 404 `Sección no encontrada`; 409 si la sección no está disponible (RN-02), ya está en la selección (RN-01) o la asignatura ya fue aprobada (RN-13).

### GET `/enrollments/selection/check`
Evalúa la selección provisional sin modificar nada.

Respuesta 200:
```json
{ "datos": { "valida": false, "conflictos": [ ], "resumen": { } } }
```
`conflictos` lista las reglas incumplidas (créditos, choques de horario, cupos, prerrequisitos). `valida` es verdadero solo si hay selección y ningún conflicto.

### DELETE `/enrollments/selection/:sectionId`
Quita una sección de la selección provisional. Respuesta 200 con la matrícula actualizada. Errores: 400 (id inválido); 404 `Esa sección no está en tu selección provisional`. Las asignaturas confirmadas no se quitan, se retiran.

### POST `/enrollments/confirm`
Confirma toda la selección provisional. Valida todas las reglas y, si se cumplen, descuenta los cupos de forma atómica, asigna el código de matrícula (`MAT-AAAA-######`) y registra los eventos `ENROLLED`.

Sin cuerpo. Respuesta 200 con la matrícula actualizada.

Errores: 400 `No tienes asignaturas en tu selección para confirmar`; 409 `No se pudo confirmar la matrícula`, con la lista de conflictos en `error` (cupos, créditos máximos, choque de horario, prerrequisitos, sección o período no disponible); 409 `Tu selección ya fue confirmada`.

Ejemplo de respuesta 409:
```json
{ "ok": false, "mensaje": "No se pudo confirmar la matrícula", "error": [ "RN-05: ...", "RN-03: ..." ] }
```

### POST `/enrollments/withdraw`
Retira una asignatura confirmada, dentro del plazo. Devuelve el cupo, recalcula los créditos y registra el evento `WITHDRAWN`.

Cuerpo: `{ "sectionId": "<id de la sección>" }`

Respuesta 200 con la matrícula actualizada.

Errores: 400 (id inválido); 404 `No estás matriculado en esa sección`; 409 `El plazo de retiro termino` (RN-08) o `Esa asignatura ya fue retirada`.

## 6. Administración (`/admin`)

Todas las rutas exigen rol `admin`; sin token responden 401 y con un estudiante, 403.

### Asignaturas

| Método y ruta | Descripción |
| --- | --- |
| GET `/admin/subjects` | Lista todas las asignaturas, incluidas las inactivas. Filtro: `q` |
| POST `/admin/subjects` | Crea una asignatura. Respuesta 201 |
| PUT `/admin/subjects/:id` | Edita los campos enviados (basta con enviar los que cambian) |
| DELETE `/admin/subjects/:id` | Desactiva la asignatura (`isActive: false`). No se elimina físicamente (RN-12) |

Cuerpo para crear:
```json
{ "code": "INF-401", "name": "Seguridad Informática", "credits": 3, "careerIds": ["<id>"], "prerequisiteIds": ["<id>"], "description": "opcional" }
```
Obligatorios: `code`, `name` y `credits` (entero entre 1 y 10).

Errores: 400 `Faltan campos obligatorios` (con la lista), `Las carreras indicadas no son válidas`, `Alguna de las carreras indicadas no existe`, `Los prerrequisitos indicados no son válidos`, `Una asignatura no puede ser prerrequisito de sí misma`, `Algún prerrequisito indicado no existe`, `No enviaste ningún dato para actualizar`; 404 `Asignatura no encontrada`; 409 si el código ya existe.

### Secciones

| Método y ruta | Descripción |
| --- | --- |
| GET `/admin/sections` | Secciones del período abierto. Filtro: `subjectId` |
| POST `/admin/sections` | Crea una sección en el período abierto. Respuesta 201 |
| PUT `/admin/sections/:id` | Edita `teacherId`, `classroom`, `schedule`, `capacity` e `isActive` |
| DELETE `/admin/sections/:id` | Desactiva la sección |

Cuerpo para crear:
```json
{
  "subjectId": "<id>", "teacherId": "<id>", "sectionCode": "1700", "classroom": "B-110", "capacity": 30,
  "schedule": [ { "day": 2, "start": "17:00", "end": "18:30" }, { "day": 4, "start": "17:00", "end": "18:30" } ]
}
```
- Obligatorios: `subjectId`, `teacherId`, `sectionCode`, `capacity` y `schedule`. El aula es opcional.
- `day` va de 1 (lunes) a 7 (domingo), y las horas usan el formato `HH:MM`.
- Al crear, los cupos libres (`availableSeats`) son iguales al cupo máximo.
- Al editar el cupo, los cupos libres se recalculan, y no se puede bajar de la cantidad de matriculados.

Errores: 400 `Faltan campos obligatorios`, `El cupo debe ser un número entero mayor que 0`, `El horario debe tener al menos un bloque`, `La hora "..." no es válida, usa el formato HH:MM`, `El día debe ser un número de 1 (lunes) a 7 (domingo)`, `La hora de fin debe ser mayor que la de inicio`, `El docente indicado no existe`, `La asignatura no existe o está inactiva`; 404 `Sección no encontrada`; 409 `No hay un período de matrícula abierto`, `No puedes bajar el cupo a N: ya hay M estudiantes matriculados`, `La sección cambió mientras la editabas, intenta de nuevo`, o código de sección repetido para esa asignatura.

### Período

| Método y ruta | Descripción |
| --- | --- |
| GET `/admin/periods` | Lista los períodos |
| PUT `/admin/periods/:id/status` | Abre o cierra un período |

Cuerpo: `{ "status": "closed" }` (valores `open` o `closed`).

Errores: 400 `El estado debe ser open o closed`; 404 `Período no encontrado`; 409 `El período ya está abierto` o `cerrado`, y `Ya hay un período abierto: <nombre>` (solo puede haber uno abierto).

### Consultas y reportes

| Ruta | Descripción |
| --- | --- |
| GET `/admin/students` | Estudiantes. Filtro `q` por nombre, correo o número de cuenta. Nunca incluye el hash de la contraseña |
| GET `/admin/enrollments` | Matrículas del período abierto: estudiante, código, total de créditos, asignaturas confirmadas y cantidad de seleccionadas |
| GET `/admin/reports/occupancy` | Ocupación de cupos por sección |

Cada fila del reporte de ocupación:
```json
{ "sectionId": "...", "subjectCode": "INF-301", "subjectName": "Programación Web II", "sectionCode": "0800",
  "teacher": "Luis Pineda", "capacity": 40, "ocupados": 30, "availableSeats": 10, "porcentaje": 75, "isActive": true }
```

## 7. Pruebas de la API

La colección de Postman `docs/postman/matricula.postman_collection.json` cubre todas estas rutas, con 84 requests y sus pruebas automáticas (casos correctos, 400, 401, 403, 404 y 409). El procedimiento de ejecución está en `docs/03-decisiones-tecnicas.md` y los resultados, en `docs/05-matriz-de-pruebas.md`.