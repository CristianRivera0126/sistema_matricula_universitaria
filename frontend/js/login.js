if (obtenerToken()) {
    window.location.href = "inicio.html"
}

// Aviso cuando se llega desde el registro
if (new URLSearchParams(window.location.search).get("registrado") === "1") {
    mostrarAlerta("alertArea", "Cuenta creada. Ya puedes iniciar sesión.", "success")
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
        window.location.href = "inicio.html"

    } catch (error) {
        mostrarAlerta("alertArea", error.message)
        boton.disabled = false
    }
}