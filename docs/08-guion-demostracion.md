# Guion de la demostración

**Sistema Integral de Matrícula Universitaria**

**Equipo:** Magnifico · **Integrantes:** Cristian David Rivera Cáceres (cuenta 20191004778), Dennis Joseth Flores Herrera (cuenta 20221002309) y Victor Andres Galves (cuenta 20211023212) · **Versión 1** · **Fecha:** 6 de diciembre de 2026

## 1. Preparación (antes de empezar)

1. MongoDB en ejecución.
2. En `backend`: `npm run seed` y `npm run dev`. Comprobar `http://localhost:3000/api/health`.
3. Abrir el frontend con Live Server, en una ventana limpia y **sin sesión iniciada**.
4. Tener listas dos ventanas: la aplicación en pantalla ancha y el modo móvil (F12 → Ctrl+Shift+M).
5. Tener abiertos Postman (con la colección importada) y MongoDB Compass.
6. Después de cada ensayo, volver a correr `npm run seed`, porque la demostración cambia los datos.

## 2. Reparto propuesto

| Parte | Responsable | Duración |
| --- | --- | --- |
| 1. Introducción y arquitectura | Integrante 1 | 2 min |
| 2. Administrador | Integrante 2 | 3 min |
| 3. Estudiante: flujo de matrícula | Integrante 1 | 4 min |
| 4. Reglas de negocio | Integrante 3 | 3 min |
| 5. Responsive, pruebas y cierre | Integrante 3 | 2 min |

## 3. Guion

### Parte 1 · Introducción y arquitectura (2 min)
- Presentar el problema: la matrícula manual genera errores de cupos, choques de horario y exceso de créditos.
- Mostrar el esquema de capas del backend: rutas, middlewares, controladores, servicios y modelos de Mongoose, con las reglas centralizadas en `rules.service.js`.
- Mencionar las tecnologías: HTML5, CSS3, Bootstrap 5 y JavaScript en el frontend; Node.js, Express y MongoDB en el backend; JWT y bcrypt en la seguridad.

### Parte 2 · Administrador (3 min)
1. Iniciar sesión como `admin@universidad.edu`.
2. **Usuarios:** crear un estudiante nuevo; mencionar que no existe registro público.
3. **Asignaturas:** crear una asignatura nueva.
4. **Secciones:** crear una sección de esa asignatura, con docente de la lista, horario y cupo.
5. **Período:** mostrar el reporte de **Ocupación de cupos** (secciones, cupos ocupados y secciones llenas).
6. Cerrar sesión.

### Parte 3 · Estudiante: flujo de matrícula (4 min)
1. Iniciar sesión como `ana.martinez@universidad.edu`.
2. **Inicio:** mostrar créditos (0 / 18) y período.
3. **Explorar:** buscar `INF-301`, **Ver secciones** y **Agregar a mi selección**.
4. **Mi selección:** revisar la barra de créditos y pulsar **Confirmar matrícula**.
5. **Mi matrícula:** mostrar el código `MAT-AAAA-######` y los créditos. Volver a **Explorar** y mostrar que el cupo de la sección bajó en 1.
6. **Comprobante:** mostrar el documento y **Imprimir o guardar PDF**.
7. **Retiro:** en **Mi matrícula**, **Retirar** → **Sí, retirar**. Mostrar que el cupo regresó y que el comprobante se actualizó.
8. **Historial:** mostrar los eventos de matrícula y retiro.

### Parte 4 · Reglas de negocio (3 min)
Con Ana, agregar cada caso y mostrar el mensaje de rechazo:

| Regla | Qué hacer | Resultado esperado |
| --- | --- | --- |
| RN-13 Asignatura ya aprobada | Agregar INF-230 sección 1130 | Rechazada: Ana ya la aprobó |
| RN-05 Choque de horario | Agregar INF-322 (10:00) e INF-340 (10:00) | La revisión muestra el choque y **Confirmar matrícula** queda desactivado |
| RN-04 Sección llena | Agregar MAT-210 sección 1500 | El botón de agregar aparece desactivado, o la confirmación se rechaza |
| RN-03 Créditos máximos | Agregar INF-350, MAT-101, ADM-101 e IND-110 | Rechazada: supera el máximo de 18 créditos |
| RN-06 Prerrequisitos | Con Carlos (`carlos.lopez@universidad.edu`), agregar INF-301 y confirmar | Rechazada: no cumple los prerrequisitos |
| RN-02 Período cerrado | Como administrador, cerrar el período y volver a entrar como estudiante | Las operaciones se rechazan; reabrir el período al terminar |

Aclarar que las reglas se validan en el servidor, y que el navegador solo ayuda al usuario.

### Parte 5 · Responsive, pruebas y cierre (2 min)
- **Responsive:** abrir el modo móvil y mostrar la barra inferior con **Más**; ensanchar la ventana para mostrar el menú superior.
- **Pérdida de conexión:** detener el backend, recargar una pantalla y mostrar el mensaje con el botón **Reintentar**; volver a iniciar el backend y reintentar.
- **Pruebas:** mostrar la colección de Postman con sus pruebas en verde y la matriz de los 13 casos obligatorios.
- **Cierre:** mencionar los documentos (análisis, modelo de datos, decisiones técnicas, reglas, matriz de pruebas, API y manual) y el repositorio con ramas y Pull Requests.

## 4. Plan B

| Si pasa esto | Qué hacer |
| --- | --- |
| El backend no arranca | Revisar que MongoDB esté en ejecución y que exista `backend/.env` |
| Las pantallas muestran 401 | Se corrió el seed con la sesión abierta: cerrar sesión y entrar de nuevo |
| Los datos quedaron alterados | Detener el backend, correr `npm run seed` y volver a iniciar |
| Falla internet (fuentes e íconos) | La aplicación funciona, pero con fuentes e íconos genéricos; tener capturas de respaldo |
| Falla una demostración en vivo | Mostrar la prueba equivalente en Postman, que está en verde |

## 5. Preguntas probables

| Pregunta | Respuesta breve |
| --- | --- |
| ¿Cómo evitan que dos estudiantes tomen el último cupo? | Con una operación atómica que descuenta el cupo solo si todavía queda alguno, y con compensación si un paso posterior falla |
| ¿Por qué no usaron transacciones? | Requieren un conjunto de réplicas, y una instalación local simple no las soporta |
| ¿Dónde están las reglas de negocio? | Centralizadas en `rules.service.js` y usadas por la selección, la confirmación y el retiro |
| ¿Cómo guardan las contraseñas? | Con hash de `bcryptjs`; el hash nunca se devuelve en la API |
| ¿Cómo se protegen las rutas? | Token JWT y un middleware de roles; el estudiante recibe 403 en las rutas del administrador |
| ¿Por qué no hay registro público? | Es una observación del ingeniero: solo el administrador crea cuentas |
| ¿Qué pasaría con un retiro después de la fecha límite? | El servidor responde 409 y el botón aparece desactivado |