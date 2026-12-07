# Manual de usuario

**Sistema Integral de Matrícula Universitaria**

**Equipo:** Magnifico · **Integrantes:** Cristian David Rivera Cáceres (cuenta 20191004778), Dennis Joseth Flores Herrera (cuenta 20221002309) y Victor Andres Galves (cuenta 20211023212) · **Versión 1** · **Fecha:** 6 de diciembre de 2026

Este manual explica cómo usar la aplicación desde la perspectiva del estudiante y del administrador. Todos los datos de ejemplo son ficticios.

## 1. Acceso al sistema

1. Abre la aplicación en el navegador (pantalla **Inicio de sesión**).
2. Escribe tu correo institucional y tu contraseña, y pulsa **Iniciar sesión**.
3. El sistema te lleva a tu pantalla inicial: el estudiante va a **Inicio** y el administrador a **Asignaturas**.

Si el correo o la contraseña son incorrectos, aparece un mensaje en rojo y no se inicia la sesión. **No existe registro público**: las cuentas las crea el administrador.

Para cerrar la sesión, usa **Salir**: en escritorio está arriba a la derecha, y en el móvil, dentro del botón **Más** de la barra inferior.

### Usuarios de prueba

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Administrador | admin@universidad.edu | Admin123! |
| Estudiante | ana.martinez@universidad.edu | Estudiante123! |
| Estudiante | carlos.lopez@universidad.edu | Estudiante123! |
| Estudiante | sofia.hernandez@universidad.edu | Estudiante123! |

## 2. Navegación

- **Escritorio y tablet:** un menú con botones en la parte superior.
- **Móvil:** una barra de pestañas fija en la parte inferior, con cuatro opciones y un botón **Más** que abre el resto de las opciones y **Salir**.
- La pestaña de la pantalla actual aparece resaltada.

## 3. Guía del estudiante

### 3.1 Inicio
Muestra tu resumen del período: nombre del período, fecha límite de matrícula y de retiro, créditos matriculados sobre el máximo (por ejemplo, 0 / 18), asignaturas confirmadas, asignaturas en tu selección y tu horario.

### 3.2 Explorar asignaturas
1. Escribe en el buscador un código o un nombre (por ejemplo, `INF-301`). La lista se filtra mientras escribes.
2. Pulsa **Ver secciones** en la asignatura que te interesa: verás cada sección con su docente, horario, aula, cupo y cupos disponibles.
3. Pulsa **Agregar a mi selección**. Si la sección no tiene cupos, el botón aparece desactivado.

Agregar una sección a la selección **no reserva cupo**: el cupo se reserva al confirmar la matrícula.

El sistema rechaza la sección y muestra un mensaje en estos casos: ya la tienes en tu selección, la asignatura ya la aprobaste, o la sección no está disponible.

### 3.3 Mi selección
Aquí armas y revisas tu matrícula antes de confirmarla.

- Arriba se ve la barra de créditos (por ejemplo, 17 / 18) y cuántos están matriculados y cuántos por confirmar.
- **Por confirmar** lista las secciones elegidas. Puedes quitar una con **Quitar**.
- El sistema revisa tu selección y te avisa de los conflictos: choques de horario, créditos que superan el máximo, secciones sin cupo o prerrequisitos no cumplidos. Mientras haya conflictos, el botón **Confirmar matrícula** permanece desactivado.
- Cuando todo está en orden, pulsa **Confirmar matrícula** y en la ventana, **Sí, confirmar**. Aparece el aviso "Matrícula confirmada correctamente", se reservan los cupos y recibes tu código de matrícula.

### 3.4 Mi matrícula
Muestra tu código de matrícula (formato `MAT-AAAA-######`), los créditos, la cantidad de asignaturas y la fecha límite de retiro, además de la lista de asignaturas matriculadas y de las retiradas.

**Para retirar una asignatura:**
1. Pulsa **Retirar** en la asignatura.
2. Confirma con **Sí, retirar** en la ventana. Se libera el cupo, se descuentan los créditos y queda registrado en el historial.

Pasada la fecha límite de retiro, el botón **Retirar** aparece desactivado y el sistema muestra un aviso.

### 3.5 Comprobante
Muestra tu matrícula vigente: estudiante, período, fecha, código de matrícula, asignaturas, secciones, horarios, créditos y estado. Pulsa **Imprimir o guardar PDF** para obtenerlo; al imprimir solo sale el comprobante, sin el menú ni los botones. Si retiras una asignatura, el comprobante se actualiza y muestra solo lo vigente. Si todavía no tienes matrícula, la pantalla te lo indica y te lleva a **Mi selección**.

### 3.6 Historial
Lista todos tus movimientos, del más reciente al más antiguo: cada **Matrícula** con sus créditos en verde (+4) y cada **Retiro** en rojo (−4), con la fecha y la hora. Los botones **Todos**, **Matrículas** y **Retiros** filtran la lista.

### 3.7 Mi perfil
Puedes consultar tus datos y actualizar tus nombres, apellidos y teléfono. El correo y el número de cuenta no se modifican. También puedes **cambiar tu contraseña**: escribe la actual y la nueva (mínimo 8 caracteres, con letras y números, y distinta de la actual). El ícono del ojo muestra u oculta lo que escribes.

## 4. Guía del administrador

El administrador tiene su propio menú: **Asignaturas**, **Secciones**, **Período** y **Usuarios**, además de **Mi perfil**.

### 4.1 Crear usuario
1. Entra a **Usuarios**.
2. Completa nombres, apellidos, correo institucional, número de cuenta, carrera y contraseña (mínimo 8 caracteres, con letras y números).
3. Pulsa el botón para crear la cuenta. El sistema crea siempre una cuenta de estudiante.

El correo y el número de cuenta no pueden repetirse: si ya existen, el sistema lo informa.

### 4.2 Asignaturas
- Muestra todas las asignaturas, con su código, nombre, créditos, carreras, prerrequisitos y estado. Se pueden buscar por código o nombre.
- **Nueva asignatura:** abre un formulario con código, nombre, créditos, carreras y prerrequisitos.
- Cada fila tiene acciones para **editar** y **desactivar**. Las asignaturas no se eliminan: se desactivan para no romper matrículas ni el historial.

### 4.3 Secciones
- Muestra las secciones del período abierto, con asignatura, sección, docente, horario, aula, cupos y estado. Se puede filtrar por asignatura.
- **Nueva sección:** elige la asignatura y el docente de la lista, escribe el código de la sección (por ejemplo, `1700`), el aula, el cupo y uno o más bloques de horario (día, hora de inicio y hora de fin).
- Al editar el cupo, los cupos libres se recalculan; no se puede bajar el cupo por debajo de la cantidad de estudiantes ya matriculados.
- Una sección se desactiva, no se elimina.

### 4.4 Período y reportes
- Muestra el período actual con su estado (**Abierto** o **Cerrado**), las fechas y los créditos máximos.
- **Cerrar período:** mientras está cerrado, los estudiantes no pueden seleccionar, confirmar ni retirar asignaturas. El período se puede volver a abrir.
- **Reportes:**
  - **Ocupación de cupos:** secciones, cupos ocupados, ocupación general en porcentaje y secciones llenas, con el detalle por sección.
  - **Matrículas:** matrículas del período con el estudiante, el código y los créditos.
  - **Estudiantes:** lista de estudiantes con búsqueda.

## 5. Reglas que verás en los mensajes

| Mensaje o situación | Qué significa |
| --- | --- |
| Ya estás matriculado en esta sección | No se puede repetir una sección |
| Ya aprobaste la asignatura | No se matricula una asignatura aprobada |
| La sección ya no tiene cupos disponibles | El cupo máximo está completo |
| Superarías el máximo de créditos | El total supera el máximo del período (18) |
| La sección choca con el horario de otra asignatura | Dos secciones coinciden en día y hora |
| No cumples los prerrequisitos de esta asignatura | Falta aprobar una asignatura previa |
| El plazo de retiro terminó | Ya pasó la fecha límite de retiro |
| El período de matrícula está cerrado | El administrador cerró el período |
| No hay conexión con el servidor | El servidor no responde: usa el botón **Reintentar** |

## 6. Problemas frecuentes

| Problema | Qué hacer |
| --- | --- |
| Aparece "No hay conexión con el servidor" | Comprueba que el backend esté en ejecución y pulsa **Reintentar** |
| La sesión se cierra sola | El token venció: inicia sesión de nuevo |
| Un estudiante abre una pantalla de administrador | El sistema lo devuelve a **Inicio**, y las rutas del servidor responden 403 |
| El botón **Confirmar matrícula** está desactivado | Revisa los conflictos que se muestran en **Mi selección** |