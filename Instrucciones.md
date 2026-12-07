# Cómo ejecutar el proyecto

**Sistema Integral de Matrícula Universitaria** · Programación Web

Integrantes: Cristian David Rivera Cáceres (20191004778), Dennis Joseth Flores Herrera (20221002309) y Victor Andres Galves (20211023212).

## Necesita tener instalado

- Node.js (versión LTS)
- MongoDB en ejecución en el puerto 27017
- Visual Studio Code con la extensión Live Server (o cualquier servidor de archivos estáticos)

## Pasos

1. **Abrir una terminal en la carpeta `backend`** e instalar las dependencias:
   ```
   npm install
   ```

2. **Crear el archivo de configuración.** Copiar `backend/.env.example` con el nombre `backend/.env`. Sirve tal cual, y solo conviene cambiar `JWT_SECRET`:
   ```
   PORT=3000
   MONGO_URI=mongodb://127.0.0.1:27017/matricula
   JWT_SECRET=cambia_este_valor
   JWT_EXPIRES_IN=1d
   ```

3. **Cargar los datos de demostración** (crea la base `matricula`):
   ```
   npm run seed
   ```

4. **Iniciar el servidor** y dejar la terminal abierta:
   ```
   npm run dev
   ```
   Debe mostrar `Servidor en http://localhost:3000`. Se puede comprobar en el navegador con `http://localhost:3000/api/health`.

5. **Abrir el frontend.** En VS Code, abrir la carpeta raíz del proyecto, hacer clic derecho en `frontend/login.html` y elegir **Open with Live Server**.

## Usuarios de prueba

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Administrador | admin@universidad.edu | Admin123! |
| Estudiante | ana.martinez@universidad.edu | Estudiante123! |
| Estudiante | carlos.lopez@universidad.edu | Estudiante123! |
| Estudiante | sofia.hernandez@universidad.edu | Estudiante123! |

No hay registro público: las cuentas nuevas las crea el administrador desde la pantalla **Crear usuario**.

## Notas

- El frontend llama a la API en `http://localhost:3000/api`, así que el backend debe estar corriendo.
- Para volver a los datos iniciales, ejecutar `npm run seed` otra vez e iniciar sesión de nuevo.
- Pruebas de la API: importar `docs/postman/matricula.postman_collection.json` en Postman (instrucciones en el `README.md`).