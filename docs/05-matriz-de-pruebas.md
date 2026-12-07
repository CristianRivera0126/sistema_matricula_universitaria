# Matriz de pruebas

**Sistema Integral de Matrícula Universitaria** · Hito 7

**Equipo:** Magnifico · **Integrantes:** Cristian David Rivera Cáceres (cuenta 20191004778), Dennis Joseth Flores Herrera (cuenta 20221002309) y Victor Andres Galves (cuenta 20211023212) · **Versión 2** · **Fecha:** 6 de diciembre de 2026

Este documento reúne los 13 casos de prueba mínimos obligatorios de los lineamientos. Cada caso indica sus precondiciones, los pasos, los datos usados, el resultado esperado, el resultado obtenido y el estado.

## 1. Cómo se ejecutaron

- **Pruebas de API:** con la colección de Postman `docs/postman/matricula.postman_collection.json` (84 requests con pruebas automáticas). Cada caso indica la carpeta y la request que lo prueba.
- **Pruebas de interfaz:** manualmente en el navegador, con el backend en marcha.
- **Precondición común:** ejecutar `npm run seed` en `backend` y reiniciar el servidor antes de empezar. Los casos de la carpeta `03 Matrícula` dependen del orden, así que se ejecutan en secuencia.
- **Datos de prueba:** administrador `admin@universidad.edu` (Admin123!); estudiantes `ana.martinez@`, `carlos.lopez@` y `sofia.hernandez@universidad.edu` (Estudiante123!).
- **Fecha de ejecución:** 6 de diciembre de 2026. **Ejecutó:** Cristian David Rivera Cáceres.

## 2. Resumen

| Estado | Casos |
| --- | --- |
| Aprobado | 13 (todos) |

## 3. Matriz

| ID | Caso | Precondiciones | Pasos | Datos utilizados | Resultado esperado | Resultado obtenido | Estado |
| --- | --- | --- | --- | --- | --- | --- | --- |
| CP-01 | Registro con correo nuevo | Seed cargado; sesión de administrador (el registro es solo para el administrador) | Postman, carpeta 01: **Registro con admin → 201** | Luis Mejía, correo `luis.<timestamp>@universidad.edu`, carrera del seed | Cuenta creada correctamente | 201; la respuesta no incluye el hash de la contraseña y el rol es `student` | Aprobado |
| CP-02 | Registro con correo duplicado | Seed cargado; sesión de administrador | Postman, carpeta 01: **Registro con correo repetido → 409** | Correo `ana.martinez@universidad.edu` | El backend rechaza el registro e informa el conflicto | 409 con mensaje de conflicto | Aprobado |
| CP-03 | Inicio de sesión incorrecto | Seed cargado | Postman, carpeta 01: **Login con contraseña incorrecta → 401** | `ana.martinez@universidad.edu` con contraseña `Incorrecta1` | Acceso denegado con mensaje adecuado | 401 con mensaje de credenciales incorrectas | Aprobado |
| CP-04 | Acceso de estudiante a ruta de administración | Sesión de Ana (estudiante) | Postman, carpeta 04: **Asignaturas con estudiante → 403**, **Secciones con estudiante → 403** y **Reporte con estudiante → 403**; carpeta 01: **Registro con estudiante → 403** | Token de Ana | 403; no se muestra información administrativa | 403 en todas las rutas probadas, sin datos administrativos en la respuesta | Aprobado |
| CP-05 | Matricular sección con cupo | Base recién sembrada; Ana sin matrícula | Carpeta 03: **Agregar INF-301 (con cupo)**, **Confirmar matrícula con cupo → 200**, **Verificar que el cupo bajó en 1** | Ana; sección INF-301 0800 (cupo 40, 10 libres) | Matrícula registrada y cupo actualizado | 200 con código `MAT-AAAA-######`; el cupo libre bajó en 1; 4 créditos en la matrícula | Aprobado |
| CP-06 | Matricular sección llena | Ana con la sección llena en su selección | Carpeta 03: **Agregar MAT-210 (sección llena)** y **Confirmar sección llena → 409 (RN-04)** | Ana; sección MAT-210 1500 (sin cupos) | Operación rechazada; no cambia la matrícula | 409 por falta de cupos; la matrícula quedó igual | Aprobado |
| CP-07 | Superar créditos máximos | Selección con más de 18 créditos | Carpeta 03: agregar INF-350, MAT-101, ADM-101 e IND-110 y **Confirmar superando créditos → 409 (RN-03)** | Ana; máximo del período: 18 créditos | Operación rechazada con explicación | 409 con mensaje del máximo de créditos | Aprobado |
| CP-08 | Matricular horario conflictivo | Selección con dos secciones que chocan | Carpeta 03: agregar INF-322 e INF-340 (ambas 10:00), **Revisar selección: muestra el choque** y **Confirmar con choque de horario → 409 (RN-05)** | Ana; INF-322 1000 e INF-340 1000 | Operación rechazada | 409 por choque de horario; la revisión de selección también lo informa | Aprobado |
| CP-09 | Matricular una sección duplicada | Ana con INF-301 en su selección | Carpeta 03: **Sección duplicada → 409 (RN-01)** | Ana; sección INF-301 0800 | Operación rechazada | 409 por sección ya seleccionada | Aprobado |
| CP-10 | Retirar fuera de fecha | Ana matriculada en INF-301; fecha límite de retiro vencida | Ver el procedimiento manual de la sección 4 | Ana; INF-301 0800 | Operación rechazada | Con la fecha límite de retiro vencida, el sistema rechaza el retiro de INF-301 con el mensaje "El plazo de retiro termino" (409). Se restauró la fecha original | Aprobado |
| CP-11 | Retiro permitido | Ana con INF-301 confirmada; fecha límite vigente | Carpeta 03: **Retirar INF-301 (dentro de fecha) → 200**, **Verificar que el cupo regresó** e **Historial → ENROLLED y WITHDRAWN** | Ana; INF-301 0800; fecha límite: 21 de enero de 2027 | Se actualizan matrícula, créditos, cupo e historial | 200; el cupo volvió al valor inicial; el historial muestra los eventos `ENROLLED` y `WITHDRAWN`; al retirar de nuevo responde 404 | Aprobado |
| CP-12 | Generar comprobante | Ana con matrícula confirmada | API: carpeta 03, **Mi matrícula (comprobante)**. Pantalla: ver el procedimiento de la sección 4 | Ana; INF-301 0800 | El documento coincide con la matrícula vigente | API: 200 con 4 créditos y el código de matrícula. En pantalla, el comprobante coincide con Mi matrícula (asignaturas, secciones, horarios, créditos, código y estado); tras el retiro muestra solo lo vigente | Aprobado |
| CP-13 | Pérdida de conexión con la API | Frontend abierto con sesión iniciada | Ver el procedimiento manual de la sección 4 | Ana | La interfaz informa el error y permite reintentar | Con el backend detenido, Explorar muestra "No hay conexión con el servidor" con el botón **Reintentar**; al encender el backend y pulsar el botón, los datos cargan. Además, un estudiante que abre una página de administrador es redirigido a `inicio.html` | Aprobado |

## 4. Procedimientos manuales

### CP-10 · Retirar fuera de fecha

1. Ejecutar `npm run seed`, reiniciar el servidor e iniciar sesión como Ana.
2. Agregar INF-301 0800 a la selección y confirmar la matrícula.
3. En MongoDB Compass, abrir la colección `periods`, editar el período abierto y poner `withdrawalDeadline` en una fecha pasada (por ejemplo, 1 de noviembre de 2026). Guardar.
4. Intentar retirar INF-301, en la pantalla **Mi matrícula** o con la request manual de Postman (carpeta `05 Manual`).
5. **Esperado:** 409 con el mensaje de plazo de retiro terminado, y la asignatura sigue confirmada.
6. Restaurar la fecha original (o ejecutar el seed otra vez).

### CP-12 · Comprobante en pantalla

1. Iniciar sesión como Ana y confirmar la matrícula de INF-301 0800.
2. Abrir **Comprobante** y comparar con **Mi matrícula**: asignaturas, secciones, horarios, créditos, código de matrícula y estado.
3. Retirar la asignatura y volver a abrir el comprobante: debe mostrar solo lo vigente.
4. Guardar capturas de ambos estados.

### CP-13 · Pérdida de conexión

1. Iniciar sesión como Ana y abrir **Explorar**.
2. Detener el backend con Ctrl+C en su terminal.
3. Recargar los datos de la pantalla (por ejemplo, buscar o cambiar un filtro).
4. **Esperado:** la interfaz muestra un mensaje de error claro, no se queda bloqueada y permite reintentar.
5. Volver a iniciar el backend (`npm run dev`) y reintentar: los datos deben cargar.
6. Guardar una captura del mensaje de error.

## 5. Evidencia

- Capturas de **Test Results** de Postman de cada carpeta (00 a 04), con las pruebas en verde.
- La colección completa está en `docs/postman/`.
- Los casos manuales se verificaron de forma directa en el navegador; no se adjuntan capturas.

## 6. Casos adicionales cubiertos en Postman

Además de los 13 casos obligatorios, la colección prueba:

- Asignatura ya aprobada (RN-13) y prerrequisitos sin cumplir (RN-06).
- Rutas sin token (401) y con rol incorrecto (403) en matrícula y administración.
- Validaciones de datos (400) al crear usuarios, asignaturas y secciones.
- Cierre y reapertura del período por el administrador, y el bloqueo de las rutas del estudiante mientras está cerrado.