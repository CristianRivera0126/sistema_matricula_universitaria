# Sistema Integral de Matrícula Universitaria

Proyecto integrador de Programación Web (full stack). Aplicación web que simula la matrícula universitaria: el estudiante consulta la oferta, arma su selección, confirma la matrícula y descarga su comprobante; el administrador gestiona la oferta, los cupos y el período. El sistema valida las reglas académicas en el servidor (cupos, créditos, choques de horario, prerrequisitos y plazo de retiro).

## Equipo

Magnifico.

| Integrante | Número de cuenta |
| --- | --- |
| Cristian David Rivera Cáceres | 20191004778 |
| Dennis Joseth Flores Herrera | 20221002309 |
| Victor Andres Galves | 20211023212 |

## Tecnologías

| Capa | Tecnología |
| --- | --- |
| Frontend | HTML5, CSS3, Bootstrap 5 y JavaScript (sin frameworks) |
| Backend | Node.js, Express y Mongoose |
| Base de datos | MongoDB (instalación local) |
| Seguridad | JWT, bcryptjs y autorización por roles |
| Pruebas de la API | Postman |

## Requisitos previos

- Node.js (versión LTS) y npm
- MongoDB instalado y en ejecución en tu equipo (puerto 27017)
- Visual Studio Code con la extensión Live Server (para abrir el frontend)
- Git

## Instalación y ejecución

### 1. Clonar el repositorio

```bash
git clone https://github.com/CristianRivera0126/sistema_matricula_universitaria.git
cd sistema_matricula_universitaria
```

### 2. Instalar el backend

```bash
cd backend
npm install
```

### 3. Configurar las variables de entorno

Copia `backend/.env.example` como `backend/.env` y ajusta los valores:

| Variable | Uso | Ejemplo |
| --- | --- | --- |
| `PORT` | Puerto del servidor | `3000` |
| `MONGO_URI` | Conexión a MongoDB | `mongodb://127.0.0.1:27017/matricula` |
| `JWT_SECRET` | Clave para firmar los tokens | Un texto propio, distinto del de ejemplo |
| `JWT_EXPIRES_IN` | Duración de la sesión | `1d` |

El archivo `.env` no se sube a Git. Si cambias el `.env`, **reinicia el servidor por completo**: nodemon no recarga ese archivo.

### 4. Cargar los datos de demostración

```bash
npm run seed
```

El seed **borra y vuelve a crear** los datos de prueba (usuarios, carreras, asignaturas, docentes, un período abierto y sus secciones). Puedes ejecutarlo las veces que quieras para volver al estado inicial. Después de un seed, las sesiones abiertas dejan de servir: hay que iniciar sesión otra vez.

`npm run db:init` es opcional: crea las colecciones y los índices sin cargar datos.

### 5. Iniciar el backend

```bash
npm run dev
```

(`npm start` ejecuta el servidor sin nodemon.) Debe mostrar `Servidor en http://localhost:3000`. Para comprobarlo, abre `http://localhost:3000/api/health`.

### 6. Abrir el frontend

Abre la carpeta raíz del proyecto en VS Code, haz clic derecho sobre `frontend/login.html` y elige **Open with Live Server**. El frontend se comunica con la API en `http://localhost:3000/api` (definido en `frontend/js/api.js`), así que el backend debe estar corriendo.

## Credenciales de prueba

Todos los datos son ficticios.

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Administrador | admin@universidad.edu | Admin123! |
| Estudiante | ana.martinez@universidad.edu | Estudiante123! |
| Estudiante | carlos.lopez@universidad.edu | Estudiante123! |
| Estudiante | sofia.hernandez@universidad.edu | Estudiante123! |

No existe registro público: las cuentas nuevas las crea el administrador desde la pantalla **Crear usuario**.

## Qué se puede hacer

**Estudiante:** ver su inicio con el resumen de créditos, explorar el catálogo con búsqueda y filtros, armar la selección provisional, confirmar la matrícula, consultar su matrícula, retirar asignaturas dentro del plazo, descargar el comprobante, ver su historial y editar su perfil y contraseña.

**Administrador:** crear usuarios, gestionar asignaturas y secciones (con docente, horario, aula y cupo), consultar estudiantes y matrículas, ver el reporte de ocupación de cupos y abrir o cerrar el período de matrícula.

## Reglas de negocio

Se validan en el backend y responden 409 con un mensaje claro cuando se incumplen:

| Regla | Descripción |
| --- | --- |
| RN-01 | No matricular dos veces la misma sección |
| RN-02 | La sección debe estar activa y el período abierto |
| RN-03 | No superar el máximo de créditos (18 por defecto) |
| RN-04 / RN-07 | La sección debe tener cupos disponibles |
| RN-05 | Sin choques de horario |
| RN-06 | Cumplir los prerrequisitos |
| RN-08 | El retiro solo es posible hasta la fecha límite |
| RN-13 | No matricular una asignatura que ya se aprobó |

El detalle completo está en `docs/04-reglas-de-negocio.md`.

## Estructura del proyecto

```
backend/
  src/
    config/        conexión a MongoDB
    models/        modelos de Mongoose (8 colecciones)
    routes/        rutas de cada módulo
    controllers/   reciben la petición y responden
    services/      lógica de negocio y reglas (rules.service.js)
    middlewares/   autenticación y roles
    utils/         respuestas, errores y tokens
    scripts/       initDb.js y seed.js
frontend/
  *.html           pantallas
  js/              un archivo por pantalla, y api.js con las funciones comunes
  css/             estilos (paleta del diseño en Figma)
docs/              análisis, modelo de datos, decisiones técnicas, reglas y Postman
```

## API

Base: `http://localhost:3000/api`. Las respuestas tienen la forma `{ ok, mensaje, datos, total, error }`. Las rutas privadas requieren la cabecera `Authorization: Bearer <token>`.

| Grupo | Rutas principales | Acceso |
| --- | --- | --- |
| Autenticación | `POST /auth/login`, `GET` y `PUT /auth/perfil`, `PUT /auth/password` | Login público; el resto con sesión |
| Creación de usuarios | `POST /auth/registro` | Solo administrador |
| Catálogo | `/catalog/subjects`, `/catalog/sections`, `/catalog/teachers`, `/catalog/periods/current` y `/catalog/careers` | Con sesión (`/catalog/careers` es pública) |
| Matrícula | `/enrollments/...` (selección, confirmación, matrícula, retiro, historial) | Estudiante |
| Administración | `/admin/subjects`, `/admin/sections`, `/admin/periods`, `/admin/students`, `/admin/enrollments`, `/admin/reports/occupancy` | Solo administrador |

Códigos HTTP: 200, 201, 400 (datos inválidos), 401 (sin sesión), 403 (sin permiso), 404, 409 (regla de negocio o duplicado) y 500.

## Pruebas con Postman

La colección está en `docs/postman/matricula.postman_collection.json` (84 requests con pruebas automáticas).

1. Ejecuta `npm run seed` y reinicia el backend.
2. En Postman, usa **Import** y selecciona el archivo.
3. Ejecuta las carpetas en orden: `00 Preparación`, `01 Autenticación`, `02 Catálogo`, `03 Matrícula` y `04 Administración`.
4. La carpeta `05 Manual` se prueba a mano (cambiando `withdrawalDeadline` en MongoDB Compass).

Para repetir una carpeta, vuelve a correr el seed.

## Documentación

| Documento | Contenido |
| --- | --- |
| `docs/01-Analisis.md` | Problema, alcance, actores y requisitos |
| `docs/02-modelo-datos.md` | Colecciones, relaciones, índices y cupos |
| `docs/03-decisiones-tecnicas.md` | Tecnologías, estructura, seguridad y endpoints |
| `docs/04-reglas-de-negocio.md` | Reglas, validaciones y su cobertura en Postman |
| `docs/05-matriz-de-pruebas.md` | Los 13 casos de prueba obligatorios |
| `docs/06-documentacion-api.md` | Todos los endpoints, con cuerpos, respuestas y errores |

Los mockups están en Figma: https://www.figma.com/design/iN0gilIMjohzSqTC51C2yv

## Flujo de trabajo con Git

- Una rama por tarea, con nombres como `feature/...`, `fix/...` o `docs/...`. Nadie trabaja directo en `main`.
- Los cambios entran a `main` mediante Pull Request.
- Las carpetas `.postman/` y `postman/` que crea Postman están en `.gitignore`.

## Problemas frecuentes

| Problema | Causa y solución |
| --- | --- |
| `ECONNREFUSED` o la página no carga datos | El backend no está corriendo: inicia `npm run dev` |
| Error 401 después de correr el seed | Los tokens anteriores ya no sirven: vuelve a iniciar sesión |
| El servidor no toma un cambio del `.env` | nodemon no recarga el `.env`: detén y vuelve a iniciar el servidor |
| `Falta la variable MONGO_URI` | No existe `backend/.env`: cópialo desde `.env.example` |
| No se puede conectar a MongoDB | Verifica que MongoDB esté en ejecución en el puerto 27017 |
| `/frontend/...` no se encuentra | Abre Live Server desde la carpeta raíz del proyecto, no desde `frontend` |