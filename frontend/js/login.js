if (obtenerToken()) {
    window.location.href = paginaInicial(obtenerUsuario())
}

async function iniciarSesion(evento) {
    evento.preventDefault()

    const email = document.getElementById("email").value.trim()
    const password = document.getElementById("password").value
    const boton = document.getElementById("loginBtn")

    if (email === "" || password === "") {
        mostrarAlerta("alertArea", "Escribe tu correo y tu contraseña")
        return
    }

    boton.disabled = true

    try {
        const datos = await peticion("/auth/login", "POST", { email, password })

        guardarSesion(datos.token, datos.usuario)
        window.location.href = paginaInicial(datos.usuario)

    } catch (error) {
        mostrarAlerta("alertArea", error.message)
        boton.disabled = false
    }
}