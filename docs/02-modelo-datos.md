# Modelo de datos

**Sistema Integral de Matrícula Universitaria** · MongoDB con Mongoose

**Equipo:** Magnificos · **Integrantes:** Cristian David Rivera Cáceres (cuenta 20191004778), Dennis Joseth Flores Herrera (cuenta 20221002309) y Victor Andres Galves (cuenta 20211023212) · **Versión 3** · **Fecha:** 6 de diciembre de 2026

## 1. Resumen

La base de datos se llama `matricula` y tiene **8 colecciones**. Criterios de diseño:

- Se usan **referencias** (`ObjectId`) entre las entidades principales y se **incrustan** solo los datos que siempre se leen juntos: el horario dentro de la sección y las asignaturas dentro de la matrícula del estudiante.
- **Nada se elimina físicamente** si otra colección lo referencia: se desactiva (`isActive` o `status`).
- Las reglas de negocio se validan en el backend; los índices únicos del modelo son la última barrera.
- Todos los datos de prueba son ficticios.

| Colección | Propósito | Requisitos relacionados |
| --- | --- | --- |
| `users` | Estudiantes y administradores | RF-01, RF-02, RF-03 |
| `careers` | Carreras | RF-01 |
| `subjects` | Asignaturas, créditos y prerrequisitos | RF-04, RF-12 |
| `periods` | Períodos, fechas y créditos máximos | RF-07, RF-10 |
| `teachers` | Docentes que dictan las secciones (dato de catálogo, sin inicio de sesión) | RF-05, RF-12 |
| `sections` | Secciones ofertadas, horario y cupos | RF-04, RF-05, RF-12, RF-13 |
| `enrollments` | Matrícula del estudiante por período | RF-06, RF-07, RF-08, RF-09, RF-10, RF-11 |
| `enrollmentEvents` | Historial de matrículas y retiros | RF-14 |

## 2. Relaciones

- Una carrera tiene muchos estudiantes: `users.careerId` → `careers`.
- Una asignatura pertenece a varias carreras: `subjects.careerIds` → `careers`.
- Una asignatura tiene prerrequisitos: `subjects.prerequisiteIds` → `subjects`.
- Una asignatura tiene varias secciones, y cada sección pertenece a un período: `sections.subjectId` → `subjects`, `sections.periodId` → `periods`.
- **Cada sección tiene un docente:** `sections.teacherId` → `teachers`.
- Un estudiante tiene **una** matrícula por período: `enrollments.studentId` → `users`, `enrollments.periodId` → `periods`.
- Cada asignatura de la matrícula apunta a su sección: `enrollments.items.sectionId` → `sections`.
- Cada evento del historial apunta al estudiante, la matrícula y la sección: `enrollmentEvents` → `users`, `enrollments`, `sections`.

## 3. Colecciones

### 3.1 users

| Campo | Tipo | Notas |
| --- | --- | --- |
| `_id` | ObjectId | Automático |
| `firstName` | String | Requerido |
| `lastName` | String | Requerido |
| `email` | String | Requerido, único, en minúsculas |
| `accountNumber` | String | Requerido para estudiantes, único |
| `passwordHash` | String | Requerido, hash de la contraseña; nunca se devuelve en la API |
| `role` | String | `student` o `admin` |
| `careerId` | ObjectId → careers | Requerido para estudiantes |
| `approvedSubjectIds` | [ObjectId → subjects] | Asignaturas aprobadas (datos de prueba), para validar prerrequisitos |
| `phone` | String | Opcional |
| `isActive` | Boolean | Por defecto `true` |
| `createdAt`, `updatedAt` | Date | Automáticos (timestamps) |

Índices: `email` único; `accountNumber` único solo cuando el campo existe (índice parcial, porque los administradores no tienen).

Las cuentas las crea el administrador; no hay registro público. La contraseña se guarda siempre como hash.

### 3.2 careers

| Campo | Tipo | Notas |
| --- | --- | --- |
| `code` | String | Requerido, único, en mayúsculas |
| `name` | String | Requerido |
| `isActive` | Boolean | Por defecto `true` |

### 3.3 subjects

| Campo | Tipo | Notas |
| --- | --- | --- |
| `code` | String | Requerido, único (por ejemplo INF-301) |
| `name` | String | Requerido |
| `credits` | Number | Requerido, entero entre 1 y 10 |
| `careerIds` | [ObjectId → careers] | Carreras donde se ofrece |
| `prerequisiteIds` | [ObjectId → subjects] | Prerrequisitos |
| `description` | String | Opcional |
| `isActive` | Boolean | Por defecto `true` |

Índices: `code` único; índice de texto sobre `code` y `name` para la búsqueda del catálogo.

### 3.4 periods

| Campo | Tipo | Notas |
| --- | --- | --- |
| `name` | String | Requerido, único (por ejemplo II período 2026) |
| `startDate`, `endDate` | Date | Inicio y fin del período |
| `enrollmentStart`, `enrollmentEnd` | Date | Ventana de matrícula |
| `withdrawalDeadline` | Date | Fecha límite de retiro |
| `maxCredits` | Number | Por defecto 18 (configurable) |
| `status` | String | `planned`, `open` o `closed` |

Índices: `name` único; índice único parcial sobre `status` cuando vale `open`, así **solo puede haber un período abierto** a la vez.

El administrador puede cerrar y reabrir el período cambiando su `status`. Con el período cerrado, las rutas del estudiante (selección, confirmación, matrícula y retiro) responden 409.

### 3.5 teachers

Los docentes son un **dato de catálogo**: no inician sesión ni tienen rol en el sistema. El administrador los elige de una lista al crear o editar una sección.

| Campo | Tipo | Notas |
| --- | --- | --- |
| `_id` | ObjectId | Automático |
| `firstName` | String | Requerido |
| `lastName` | String | Requerido |
| `email` | String | Requerido, único, en minúsculas |
| `department` | String | Opcional |
| `isActive` | Boolean | Por defecto `true` |
| `createdAt`, `updatedAt` | Date | Automáticos (timestamps) |

Índices: `email` único.

### 3.6 sections

| Campo | Tipo | Notas |
| --- | --- | --- |
| `subjectId` | ObjectId → subjects | Requerido |
| `periodId` | ObjectId → periods | Requerido |
| `sectionCode` | String | Requerido (por ejemplo 0800) |
| `teacherId` | ObjectId → teachers | Requerido |
| `classroom` | String | Aula |
| `capacity` | Number | Cupo máximo, mínimo 1 |
| `availableSeats` | Number | Cupos libres, entre 0 y `capacity` |
| `schedule` | [ { day, startMin, endMin } ] | Horario normalizado: `day` de 1 (lunes) a 7, y las horas en minutos desde la medianoche (08:00 = 480); `endMin` debe ser mayor que `startMin` |
| `isActive` | Boolean | Por defecto `true` |

Índices: único sobre (`subjectId`, `periodId`, `sectionCode`); índice sobre (`periodId`, `isActive`).

Guardar el horario como día y minutos hace que detectar un choque sea una simple comparación de rangos.

Cuando el administrador crea una sección, esta queda en el período abierto con `availableSeats` igual a `capacity`. Al editar el cupo, `availableSeats` se recalcula (nuevo cupo menos los matriculados) con un filtro optimista, y el cupo no puede bajar de la cantidad de matriculados (409). El horario se recibe como `HH:MM` y se guarda en minutos.

### 3.7 enrollments

Un documento por estudiante y período. Incluye la selección provisional y la matrícula confirmada.

| Campo | Tipo | Notas |
| --- | --- | --- |
| `code` | String | Único, generado por el backend (formato MAT-AAAA-######); es el código del comprobante |
| `studentId` | ObjectId → users | Requerido |
| `periodId` | ObjectId → periods | Requerido |
| `items` | [ item ] | Asignaturas de la matrícula (ver abajo) |
| `totalCredits` | Number | Suma de créditos de los items confirmados; se recalcula en cada cambio |
| `createdAt`, `updatedAt` | Date | Automáticos |

Cada item de `items`:

| Campo | Tipo | Notas |
| --- | --- | --- |
| `sectionId` | ObjectId → sections | Requerido |
| `subjectId` | ObjectId → subjects | Para consultas rápidas |
| `credits` | Number | Créditos al momento de matricular |
| `status` | String | `selected` (provisional), `confirmed` o `withdrawn` |
| `confirmedAt` | Date | Fecha de confirmación |
| `withdrawnAt` | Date | Fecha de retiro |

La selección provisional **no reserva cupo**: el cupo se descuenta al confirmar.

Índices: único sobre (`studentId`, `periodId`); `code` único; índice sobre `items.sectionId` (para ver los matriculados de una sección).

### 3.8 enrollmentEvents

Registro de solo agregar: sus documentos nunca se editan ni se eliminan.

| Campo | Tipo | Notas |
| --- | --- | --- |
| `type` | String | `ENROLLED` o `WITHDRAWN` |
| `studentId` | ObjectId → users | Requerido |
| `enrollmentId` | ObjectId → enrollments | Requerido |
| `periodId` | ObjectId → periods | Requerido |
| `sectionId` | ObjectId → sections | Requerido |
| `subjectId` | ObjectId → subjects | Requerido |
| `creditsDelta` | Number | +4 al matricular, −3 al retirar, etc. |
| `performedBy` | ObjectId → users | Quién realizó la operación |
| `occurredAt` | Date | Fecha del evento |

Índices: (`studentId`, `occurredAt` descendente) para el historial; `sectionId`.

## 4. Reglas de negocio y su respaldo en el modelo

| Regla | Cómo se valida |
| --- | --- |
| RN-01 Sin secciones duplicadas | Se revisa `items` de la matrícula del período; índice único (`studentId`, `periodId`) evita dos matrículas |
| RN-02 Sección o período no válidos | `sections.isActive` y `periods.status = open` |
| RN-03 Créditos máximos | Se suma `credits` de los items confirmados más los nuevos y se compara con `periods.maxCredits` |
| RN-04 y RN-07 Cupos | Descuento atómico de `availableSeats` solo si es mayor que 0 |
| RN-05 Choque de horario | Comparación de `schedule` (mismo `day` y rangos de minutos que se cruzan) |
| RN-06 Prerrequisitos | `subjects.prerequisiteIds` debe estar contenido en `users.approvedSubjectIds` |
| RN-08 Fecha de retiro | Se compara la fecha actual con `periods.withdrawalDeadline` |
| RN-09 Identificador y fecha | `enrollments.code` único y `items.confirmedAt` |
| RN-10 Total y comprobante | `totalCredits` se recalcula tras cada cambio; el comprobante se arma con los items `confirmed` |
| RN-11 Concurrencia | Operación atómica sobre `sections` (ver sección 5) |
| RN-12 Sin borrado físico | `isActive` y `status` en lugar de eliminar, también para docentes con secciones asignadas |
| RN-13 Asignatura ya aprobada | El `subjectId` de la sección no debe estar en `users.approvedSubjectIds` |

## 5. Cupos y concurrencia

Para evitar que dos estudiantes tomen el último cupo a la vez, el descuento se hace en **una sola operación atómica** sobre la sección:

```js
Section.findOneAndUpdate(
  { _id: sectionId, isActive: true, availableSeats: { $gt: 0 } },
  { $inc: { availableSeats: -1 } },
  { new: true }
);
```

Si devuelve `null`, no había cupo y se rechaza la matrícula. Al retirar se hace el incremento (`+1`), sin superar `capacity`.

Orden recomendado al confirmar: validar reglas, descontar el cupo de cada sección, guardar los items y el total, y registrar el evento. Si un paso posterior falla, se **compensa** devolviendo los cupos ya descontados.

Las transacciones de MongoDB requieren un conjunto de réplicas, y una instalación local simple (standalone) no las soporta. Por eso el diseño usa operaciones atómicas con compensación.

## 6. Documentos de ejemplo

Docente:

```json
{
  "firstName": "Docente",
  "lastName": "De Ejemplo",
  "email": "docente.ejemplo@universidad.edu",
  "department": "Ingeniería en Sistemas",
  "isActive": true
}
```

Sección:

```json
{
  "subjectId": "ObjectId de INF-301",
  "periodId": "ObjectId de II período 2026",
  "sectionCode": "0800",
  "teacherId": "ObjectId de Docente De Ejemplo",
  "classroom": "B-204",
  "capacity": 40,
  "availableSeats": 10,
  "schedule": [
    { "day": 1, "startMin": 480, "endMin": 570 },
    { "day": 3, "startMin": 480, "endMin": 570 }
  ],
  "isActive": true
}
```

Matrícula con una asignatura confirmada y otra retirada:

```json
{
  "code": "MAT-2026-000124",
  "studentId": "ObjectId de Ana Martínez",
  "periodId": "ObjectId de II período 2026",
  "items": [
    { "sectionId": "ObjectId de INF-301 0800", "subjectId": "ObjectId de INF-301", "credits": 4, "status": "confirmed", "confirmedAt": "2026-08-10T15:00:00Z" },
    { "sectionId": "ObjectId de MAT-210 1500", "subjectId": "ObjectId de MAT-210", "credits": 3, "status": "withdrawn", "confirmedAt": "2026-08-10T15:00:00Z", "withdrawnAt": "2026-08-12T14:00:00Z" }
  ],
  "totalCredits": 4
}
```

## 7. Datos de demostración (seed)

El script de seed debe crear, como mínimo:

- 1 administrador y 3 o más estudiantes, con contraseñas de prueba documentadas en el README.
- 4 o más carreras y 10 o más asignaturas, algunas con prerrequisitos.
- **4 o más docentes de prueba.**
- 1 período abierto con fechas de matrícula y de retiro vigentes.
- 12 o más secciones, cada una con su docente, incluyendo una sin cupo, dos con choque de horario entre sí y una cerca del límite.
- 1 estudiante con asignaturas aprobadas (Ana Martínez: INF-101, INF-201 e INF-230), para probar prerrequisitos (RN-06) y asignatura ya aprobada (RN-13).
- Situaciones que permitan ejecutar los 13 casos de prueba obligatorios.

## 8. Decisiones y supuestos

- **Matrícula incrustada:** las asignaturas van dentro de un solo documento por estudiante y período. Así el comprobante y el total de créditos salen de una sola lectura.
- **Docentes como colección ligera:** `teachers` evita nombres escritos de formas distintas para un mismo docente y permite elegirlo de una lista. No tiene inicio de sesión ni CRUD en esta versión; se carga con el seed y se consulta con un endpoint de solo lectura.
- **Aprobadas en `users`:** `approvedSubjectIds` evita crear otra colección solo para los prerrequisitos; se carga con el seed.
- **Sin borrado físico:** se usa `isActive` y `status`, para no romper matrículas ni el historial.
- **Reporte de ocupación sin colección propia:** se calcula al consultarlo a partir de las secciones; no se guarda.
- **Cierre del período:** se controla con `periods.status`; no se borran ni se copian datos.
- **Historial de solo agregar:** `enrollmentEvents` es la fuente para RF-14 y para auditar cambios.
- **Códigos:** los genera el backend con el formato MAT-AAAA-######.
- **Pendiente de confirmar por el equipo:** si se agregan campos o si la selección provisional se conserva en la base de datos tal como está aquí.
