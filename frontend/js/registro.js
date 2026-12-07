// Solo un admin puede entrar a esta pantalla
const sesion = obtenerUsuario()
if (!exigirSesion() || sesion.role !== "admin") {
    window.location.href = "inicio.html"
}

cargarCarreras()

// Llena el selector con las carreras activas
async function cargarCarreras() {
    const select = document.getElementById("careerId")

    try {
        const carreras = await peticion("/catalog/careers")

        select.innerHTML = '<option value="">Selecciona tu carrera...</option>'

        for (const carrera of carreras) {
            const opcion = document.createElement("option")
            opcion.value = carrera._id
            opcion.textContent = carrera.name
            select.appendChild(opcion)
        }

    } catch (error) {
        select.innerHTML = '<option value="">No se pudieron cargar las carreras</option>'
        mostrarAlerta("alertArea", error.message)
    }
}

// Devuelve un texto con el primer problema que encuentre, o null si todo está bien
function validarFormulario(datos, confirmacion) {
    const campos = [datos.firstName, datos.lastName, datos.email, datos.accountNumber, datos.careerId, datos.password]

    if (campos.some((valor) => valor === "")) {
        return "Completa todos los campos"
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.email)) {
        return "El correo no tiene un formato válido"
    }

    if (datos.password.length < 8 || !/[A-Za-z]/.test(datos.password) || !/\d/.test(datos.password)) {
        return "La contraseña debe tener al menos 8 caracteres, con letras y números"
    }

    if (datos.password !== confirmacion) {
        return "Las contraseñas no coinciden"
    }

    return null
}

async function registrarse(evento) {
    evento.preventDefault()

    const datos = {
        firstName: document.getElementById("firstName").value.trim(),
        lastName: document.getElementById("lastName").value.trim(),
        email: document.getElementById("email").value.trim(),
        accountNumber: document.getElementById("accountNumber").value.trim(),
        careerId: document.getElementById("careerId").value,
        password: document.getElementById("password").value,
    }
    const confirmacion = document.getElementById("confirmPassword").value

    const problema = validarFormulario(datos, confirmacion)
    if (problema) {
        mostrarAlerta("alertArea", problema)
        return
    }

    const boton = document.getElementById("registroBtn")
    boton.disabled = true

    try {
        await peticion("/auth/registro", "POST", datos)

        mostrarToast("Usuario creado correctamente")
        document.getElementById("registroForm").reset()
        boton.disabled = false

    } catch (error) {
        mostrarAlerta("alertArea", error.message)
        boton.disabled = false
    }
}

function mostrarPassword() {
    const campo = document.getElementById("password")
    const boton = document.getElementById("btnMostrarPassword")

    if (campo.type === "password") {
        campo.type = "text"
        boton.textContent = "Ocultar"
    } else {
        campo.type = "password"
        boton.textContent = "Mostrar"
    }

}
