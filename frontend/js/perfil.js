const ROLES = { student: "Estudiante", admin: "Administrador" }

if (exigirSesion()) {
    pintarNavbar("perfil")
    cargarPerfil()
}

async function cargarPerfil() {
    try {
        const perfil = await peticion("/auth/perfil")

        document.getElementById("firstName").value = perfil.firstName
        document.getElementById("lastName").value = perfil.lastName
        document.getElementById("phone").value = perfil.phone || ""
        document.getElementById("email").value = perfil.email
        document.getElementById("accountNumber").value = perfil.accountNumber || "—"
        document.getElementById("career").value = perfil.careerId ? perfil.careerId.name : "—"
        document.getElementById("role").value = ROLES[perfil.role] || perfil.role

        document.getElementById("contenido").classList.remove("d-none")

    } catch (error) {
        document.getElementById("contenido").classList.remove("d-none")
        mostrarAlerta("alertPerfil", error.message)
    } finally {
        document.getElementById("cargando").classList.add("d-none")
    }
}

async function guardarPerfil(evento) {
    evento.preventDefault()

    const datos = {
        firstName: document.getElementById("firstName").value.trim(),
        lastName: document.getElementById("lastName").value.trim(),
        phone: document.getElementById("phone").value.trim(),
    }

    if (datos.firstName === "" || datos.lastName === "") {
        mostrarAlerta("alertPerfil", "Los nombres y los apellidos no pueden estar vacíos")
        return
    }

    const boton = document.getElementById("btnPerfil")
    boton.disabled = true

    try {
        const perfil = await peticion("/auth/perfil", "PUT", datos)

        // Se actualiza el nombre guardado en el navegador
        const sesion = obtenerUsuario()
        if (sesion) {
            sesion.firstName = perfil.firstName
            sesion.lastName = perfil.lastName
            guardarSesion(obtenerToken(), sesion)
        }

        document.getElementById("alertPerfil").innerHTML = ""
        mostrarToast("Perfil actualizado")

    } catch (error) {
        mostrarAlerta("alertPerfil", error.message)
    } finally {
        boton.disabled = false
    }
}

// Devuelve un texto con el primer problema que encuentre o null si todo está bien
function validarPassword(actual, nueva, confirmacion) {
    if (actual === "" || nueva === "" || confirmacion === "") {
        return "Completa los tres campos"
    }

    if (nueva.length < 8 || !/[A-Za-z]/.test(nueva) || !/\d/.test(nueva)) {
        return "La nueva contraseña debe tener al menos 8 caracteres, con letras y números"
    }

    if (nueva === actual) {
        return "La nueva contraseña debe ser diferente a la actual"
    }

    if (nueva !== confirmacion) {
        return "Las contraseñas no coinciden"
    }

    return null
}

async function cambiarPassword(evento) {
    evento.preventDefault()

    const actual = document.getElementById("currentPassword").value
    const nueva = document.getElementById("newPassword").value
    const confirmacion = document.getElementById("confirmPassword").value

    const problema = validarPassword(actual, nueva, confirmacion)
    if (problema) {
        mostrarAlerta("alertPassword", problema)
        return
    }

    const boton = document.getElementById("btnPassword")
    boton.disabled = true

    try {
        await peticion("/auth/password", "PUT", { currentPassword: actual, newPassword: nueva })

        document.getElementById("passwordForm").reset()
        document.getElementById("alertPassword").innerHTML = ""
        mostrarToast("Contraseña actualizada")

    } catch (error) {
        mostrarAlerta("alertPassword", error.message)
    } finally {
        boton.disabled = false
    }
}