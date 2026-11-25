// sin sesión se vuelve al login
if (exigirSesion()) {
    pintarNavbar("inicio")
    cargarInicio()
}

async function cargarInicio() {
    try {
        // Se pide el perfil al servidor para confirmar que el token sigue siendo válido
        const perfil = await peticion("/auth/perfil")

        document.getElementById("saludo").textContent =
            `Hola, ${perfil.firstName} ${perfil.lastName}`

        if (perfil.careerId) {
            document.getElementById("carrera").textContent = perfil.careerId.name
        }

    } catch (error) {
        mostrarAlerta("alertArea", error.message)
    }
}