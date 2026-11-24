// Configuración y funciones comunes a todas las pantallas

const API_URL = "http://localhost:3000/api";


function guardarSesion(token, usuario) {
    localStorage.setItem("token", token)
    localStorage.setItem("usuario", JSON.stringify(usuario))
}

function obtenerToken() {
    return localStorage.getItem("token")
}

function obtenerUsuario() {
    const texto = localStorage.getItem("usuario")
    return texto ? JSON.parse(texto) : null
}

function cerrarSesion() {
    localStorage.removeItem("token")
    localStorage.removeItem("usuario")
    window.location.href = "login.html"
}

// Si no hay sesión, manda al login. Se llama al inicio de las pantallas protegidas
function exigirSesion() {
    if (!obtenerToken()) {
        window.location.href = "login.html"
        return false
    }
    return true
}

// Hace la petición y devuelve data.datos
async function peticion(ruta, metodo = "GET", cuerpo = null) {

    const headers = { "Content-Type": "application/json" }

    const token = obtenerToken()
    if (token) {
        headers["Authorization"] = `Bearer ${token}`
    }

    const opciones = { method: metodo, headers }
    if (cuerpo !== null) {
        opciones.body = JSON.stringify(cuerpo)
    }

    let response
    try {
        response = await fetch(`${API_URL}${ruta}`, opciones)
    } catch (error) {
        throw new Error("No hay conexión con el servidor")
    }

    const data = await response.json()

    // Token vencido o inválido. se cierra la sesión
    if (response.status === 401 && token) {
        cerrarSesion()
    }

    if (!data.ok) {
        throw new Error(data.mensaje)
    }

    return data.datos
}

// Muestra un mensaje en un contenedor. tipo "danger", "success".
function mostrarAlerta(idContenedor, mensaje, tipo = "danger") {
    const contenedor = document.getElementById(idContenedor)
    contenedor.innerHTML = ""

    const alerta = document.createElement("div")
    alerta.className = `alert alert-${tipo}`
    alerta.setAttribute("role", "alert")
    alerta.textContent = mensaje

    contenedor.appendChild(alerta)
}