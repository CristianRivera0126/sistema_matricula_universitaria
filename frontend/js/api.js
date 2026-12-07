// funciones comunes a todas las pantallas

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

// Si no hay sesión, manda al login. Se llama al inicio de las pantallas
function exigirSesion() {
    if (!obtenerToken()) {
        window.location.href = "login.html"
        return false
    }
    return true
}

//Pantallas del Admin
function exigirAdmin(){
    if(!exigirSesion()){
        return false
    }

    const usuario = obtenerUsuario()
    if (!usuario || usuario.role !== "admin") {
        window.location,href = "inicio.html"
        return false
    }

    return true
}

//Mostrar u Ocultar la contraseña
function alternarPassword(idCampo, idBoton) {
    const campo = document.getElementById(idCampo)
    const icono = document.querySelector(`#${idBoton} i`)
    const visible = campo.type === "text"

    campo.type = visible ? "password" : "text"
    icono.className = visible ? "bi bi-eye" : "bi bi-eye-slash"
}

//Despues de iniciar Sesion
function paginaInicial(usuario){
    return usuario && usuario.role === "admin" ? "admin-asignaturas.html" : "inicio.html"
}

// Hace la petición de la API y devuelve data.datos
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
        const error = new Error(data.mensaje)
        error.detalle = data.error
        throw error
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

//Evitar que el texto de la base de datos se interprete como HTML
function escaparHtml(texto){
    return String(texto ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g,"&#39;")
}

const DIAS_SEMANA = ["","Lun","Mar","Mié","Jue","Vie","Sáb","Dom"]

function minutosAHora(minutos){
    const horas = String(Math.floor(minutos / 60)).padStart(2,"0")
    const mins = String(minutos % 60).padStart(2, "0")
    return `${horas}:${mins}`
}

function formatearHorario(horario){
    return horario
        .map((bloque) => `${DIAS_SEMANA[bloque.day]}
    ${minutosAHora(bloque.startMin)}-${minutosAHora(bloque.endMin)}`)
    .join(" . ")
}

//Menú del Estudiante
const MENU = [
    {id: "inicio", texto: "Inicio", icono: "bi-house", pagina: " inicio.html"},
    {id: "explorar", texto: "Explorar", icono: "bi-search", pagina: "explorar.html" },
    {id: "seleccion", texto: "Mi selección", icono: "bi-list-check", pagina: "seleccion.html" },
    {id: "matricula", texto: "Mi matricula", incono: "bi-journal-check", pagina: "mi_matricula.html"},
    {id: "comprobante", texto: "Comprobante", icono: "bi-file-earmark-text", pagina: "comprobante.html"},
    { id: "historial", texto: "Historial", icono: "bi-clock-history", pagina: "historial.html" },
]

// Menú del administrador
const MENU_ADMIN = [
    { id: "asignaturas", texto: "Asignaturas", icono: "bi-book", pagina: "admin-asignaturas.html" },
    { id: "secciones", texto: "Secciones", icono: "bi-calendar3", pagina: "admin-secciones.html" },
    { id: "periodo", texto: "Período y reportes", icono: "bi-bar-chart", pagina: "admin-periodo.html" },
    { id: "usuarios", texto: "Crear usuario", icono: "bi-person-plus", pagina: "registro.html" },
]

//Dibuja la navbar

function pintarNavbar(activa) {
    const usuario = obtenerUsuario()
    const opciones = usuario && usuario.role === "admin" ? MENU_ADMIN : MENU

    const enlaces = opciones.map((opcion) => `
        <a href="${opcion.pagina}" class="btn btn-sm ${opcion.id === activa ? "btn-light" : "btn-outline-light"}">
          <i class="bi ${opcion.icono} me-1"></i>${opcion.texto}
        </a>`).join("")

    document.getElementById("navbar").innerHTML = `
    <nav class="navbar navbar-dark app-navbar">
      <div class="container flex-wrap gap-2">
        <span class="navbar-brand fw-bold d-flex align-items-center gap-2 mb-0">
          <span class="brand-mark"><i class="bi bi-mortarboard-fill"></i></span>
          Matrícula
        </span>
        <div class="d-flex flex-wrap gap-2">
          ${enlaces}
          <button class="btn btn-sm btn-outline-light" onclick="cerrarSesion()">
            <i class="bi bi-box-arrow-right me-1"></i>Salir
          </button>
        </div>
      </div>
    </nav>`
}

// Mensaje flotante tipo, "success" o "danger"
function mostrarToast(mensaje, tipo = "success") {
    const aviso = document.createElement("div")
    aviso.className = `toast-msg toast-${tipo}`
    aviso.setAttribute("role", "status")
    aviso.textContent = mensaje

    document.body.appendChild(aviso)

    setTimeout(function () {
        aviso.remove()
    }, 3500)
}