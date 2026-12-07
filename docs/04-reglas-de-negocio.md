# Reglas de negocio

**Sistema Integral de Matrícula Universitaria** · Hito 1

**Equipo:** Magnificos · **Integrantes:** Cristian David Rivera Cáceres (cuenta 20191004778), Dennis Joseth Flores Herrera (cuenta 20221002309) y Victor Andres Galves (cuenta 20211023212) · **Versión 2** · **Fecha:** 6 de diciembre de 2026

Este documento define las reglas de negocio, dónde se validan y cómo responde el sistema cuando se incumplen. Las reglas viven en **un solo lugar del backend** (el servicio `rules`) y las usan por igual la selección, la confirmación y el retiro. Así una regla se escribe, se prueba y se corrige una sola vez.

## 1. Principios

- **Se validan en el servidor.** Las validaciones del navegador son solo una ayuda para el usuario.
- **Una regla, una función.** Cada regla tiene su función dentro del servicio `rules`, con un nombre claro en español.
- **Respuestas coherentes.** Una regla incumplida responde **409** (conflicto) con un mensaje claro; un dato con formato inválido responde **400**; un recurso inexistente, **404**.
- **Parámetros configurables.** Los valores que pueden cambiar (créditos máximos, fechas, estado del período) se leen de la colección `periods`, no están escritos en el código.

## 2. Reglas

| ID | Regla | Datos que usa | Mensaje al incumplirse | Requisito |
| --- | --- | --- | --- | --- |
| RN-01 | Un estudiante no puede matricular dos veces la misma sección en el mismo período | Items de `enrollments` | Ya estás matriculado en esta sección | RF-07 |
| RN-02 | La sección debe estar activa y el período abierto | `sections.isActive`, `periods.status` | La sección no está disponible o el período de matrícula está cerrado | RF-07 |
| RN-03 | No se puede superar el máximo de créditos | `credits` de los items confirmados, `periods.maxCredits` | Superarías el máximo de N créditos del período | RF-07 |
| RN-04 | La sección debe tener cupos disponibles | `sections.availableSeats` | La sección ya no tiene cupos disponibles | RF-13 |
| RN-05 | No puede haber choque de horario con otra sección matriculada | `sections.schedule` | La sección choca con el horario de otra asignatura matriculada | RF-07 |
| RN-06 | Se deben haber aprobado los prerrequisitos de la asignatura | `subjects.prerequisiteIds`, `users.approvedSubjectIds` | No cumples los prerrequisitos de esta asignatura | RF-07 |
| RN-07 | Una sección no puede tener más matriculados que su cupo máximo | `capacity`, `availableSeats` | La sección ya no tiene cupos disponibles | RF-13 |
| RN-08 | El retiro solo es posible hasta la fecha límite | `periods.withdrawalDeadline` | El plazo de retiro terminó | RF-10 |
| RN-09 | Toda matrícula confirmada tiene un código único y una fecha de confirmación | `enrollments.code`, `items.confirmedAt` | (lo asigna el sistema) | RF-07 |
| RN-10 | El total de créditos y el comprobante se recalculan tras cada cambio | `items`, `totalCredits` | (lo hace el sistema) | RF-08, RF-11 |
| RN-11 | Los cupos se descuentan sin sobreasignaciones por concurrencia | Operación atómica sobre `sections` | La sección ya no tiene cupos disponibles | RF-13 |
| RN-12 | No se elimina físicamente información que otras colecciones referencian | `isActive` y `status` | (se desactiva en lugar de borrar) | RF-12 |
| RN-13 | No se puede matricular una asignatura que el estudiante ya aprobó | `subjects` de la sección, `users.approvedSubjectIds` | Ya aprobaste la asignatura (código) | RF-07 |

## 3. Detalle de las reglas de cálculo

**Créditos (RN-03).** Se suman los créditos de las asignaturas ya **confirmadas** del estudiante en el período y los de las secciones que desea confirmar. Si la suma supera `maxCredits`, se rechaza. Las asignaturas retiradas no cuentan, y las que solo están seleccionadas se cuentan únicamente al previsualizar.

**Choque de horario (RN-05).** Cada sección guarda su horario como bloques con un día (1 = lunes) y minutos desde la medianoche. Dos bloques chocan cuando son del mismo día y se cruzan, es decir, cuando cada uno empieza antes de que el otro termine. Si un bloque termina exactamente cuando empieza otro, **no** hay choque. Se compara cada bloque de la sección nueva contra los de cada sección confirmada.

**Prerrequisitos (RN-06).** Todos los prerrequisitos de la asignatura deben estar en la lista de asignaturas aprobadas del estudiante. Si la asignatura no tiene prerrequisitos, la regla se cumple.

**Asignatura ya aprobada (RN-13).** Se compara la asignatura de la sección con la lista de asignaturas aprobadas del estudiante. Si ya está aprobada, se rechaza con 409 al agregarla a la selección y también al evaluar o confirmar. La función se llama `reglaYaAprobada`.

**Cupos (RN-04, RN-07 y RN-11).** Es la única regla que modifica datos: se descuenta un cupo con una operación atómica que solo se aplica si todavía quedan cupos. Si no se aplicó, no había cupo. Al retirar se devuelve el cupo, sin superar el máximo de la sección.

## 4. Organización en el código

Un servicio `rules`, con una función por regla (en español), por ejemplo: validar sección activa y período abierto, validar duplicado, validar créditos, validar choque de horario, validar prerrequisitos, validar fecha de retiro y descontar cupo.

Dos funciones de más alto nivel usan las anteriores:

| Función | Uso | Comportamiento |
| --- | --- | --- |
| Evaluar selección | Selección provisional (RF-06) | Revisa todas las reglas **sin modificar nada** y devuelve la lista completa de conflictos, para mostrarlos en pantalla |
| Confirmar matrícula | Confirmación (RF-07) | Evalúa la selección; si hay algún conflicto, responde 409 con la lista. Si no hay, descuenta los cupos, guarda la matrícula y registra los eventos |

El descuento de cupos va **al final**, porque es el único paso que modifica datos. Si un paso posterior falla, se devuelven los cupos ya descontados.

## 5. Orden de las validaciones

1. El estudiante tiene sesión y el rol correcto.
2. La sección existe, está activa y el período está abierto (RN-02).
3. No es una sección duplicada (RN-01) ni una asignatura ya aprobada (RN-13).
4. Cumple los prerrequisitos (RN-06).
5. No supera los créditos máximos (RN-03).
6. No hay choque de horario (RN-05).
7. Hay cupo disponible, y se descuenta de forma atómica (RN-04, RN-07 y RN-11).
8. Se guarda la matrícula con su código y fecha (RN-09), se recalcula el total (RN-10) y se registra el evento del historial.

## 6. Relación con los casos de prueba obligatorios

| Caso de prueba | Regla probada |
| --- | --- |
| Matricular una sección con cupo | RN-04, RN-09, RN-10 |
| Matricular una sección llena | RN-04, RN-07, RN-11 |
| Superar los créditos máximos | RN-03 |
| Matricular un horario conflictivo | RN-05 |
| Matricular una sección duplicada | RN-01 |
| Retirar fuera de fecha | RN-08 |
| Retiro permitido | RN-08, RN-10 |
| Generar el comprobante | RN-10 |

Casos adicionales recomendados, que no están entre los 13 obligatorios: sección o período no disponible (RN-02), prerrequisitos sin cumplir (RN-06), asignatura ya aprobada (RN-13) y dos solicitudes simultáneas por el último cupo (RN-11).

## 7. Retiro

Al retirar una asignatura:

1. Se verifica que la fecha actual no supere `withdrawalDeadline` (RN-08).
2. Se verifica que la asignatura esté confirmada en la matrícula del estudiante.
3. Se marca como retirada y se registra la fecha.
4. Se devuelve el cupo a la sección, sin superar el máximo.
5. Se recalcula el total de créditos (RN-10) y se registra el evento `WITHDRAWN` en el historial.
6. El comprobante refleja de inmediato las asignaturas vigentes.

## 8. Cobertura en Postman

La carpeta `03 Matrícula` de la colección prueba las reglas con la base recién sembrada:

| Regla | Request de Postman | Resultado esperado |
| --- | --- | --- |
| RN-01 | Sección duplicada → 409 (RN-01) | 409 |
| RN-13 | Asignatura ya aprobada → 409 (RN-13) | 409 |
| RN-04 | Confirmar sección llena → 409 (RN-04) | 409 |
| RN-05 | Confirmar con choque de horario → 409 (RN-05) | 409 |
| RN-03 | Confirmar superando créditos → 409 (RN-03) | 409 |
| RN-06 | Carlos confirma → 409 (RN-06 prerrequisitos) | 409 |
| RN-09 y RN-10 | Confirmar matrícula con cupo → 200 y Mi matrícula (comprobante) | 200, código MAT-AAAA-###### y total de créditos |
| RN-08 (dentro de plazo) | Retirar INF-301 (dentro de fecha) → 200 | 200, y el cupo regresa |
| RN-08 (fuera de plazo) | Carpeta 05 Manual: Retirar fuera de fecha → 409 | 409; se prueba a mano cambiando `withdrawalDeadline` en Compass |

Con el período cerrado por el administrador, las rutas del estudiante responden 409 (RN-02); la carpeta `04 Administración` lo comprueba al cerrar y reabrir el período.

## 9. Cambios de la versión 2

- Datos del equipo en el encabezado.
- Nueva regla RN-13 y su función `reglaYaAprobada`.
- Corrección en la regla de retiro (RN-08): la comparación usaba un campo mal escrito del período y rechazaba todos los retiros. Postman lo detectó y quedó corregido.
- Sección de cobertura en Postman.
