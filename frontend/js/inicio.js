// Pantalla de estudiantes: sin sesión se vuelve al login y el admin va a su panel
if (exigirSesion()) {
    const usuario = obtenerUsuario()

    if (usuario && usuario.role === "admin") {
        window.location.href = paginaInicial(usuario)
    } else {
        pintarNavbar("inicio")
        cargarInicio()
    }
}

function formatearFecha(fecha) {
    return new Date(fecha).toLocaleDateString("es-HN")
}

async function cargarInicio() {
    try {
        // Se pide el perfil al servidor para confirmar que el token sigue siendo válido
        const perfil = await peticion("/auth/perfil")

        document.getElementById("saludo").textContent = `Hola, ${perfil.firstName} ${perfil.lastName}`
        document.getElementById("carrera").textContent = perfil.careerId ? perfil.careerId.name : ""

    } catch (error) {
        mostrarAlerta("alertArea", error.message)
        document.getElementById("cargando").classList.add("d-none")
        return
    }

    try {
        const datos = await peticion("/enrollments/me")
        pintarResumen(datos.periodo, datos.matricula)

    } catch (error) {
        // si el periodo de matricula esta cerrado
        mostrarAlerta("alertArea", error.message, "warning")
    } finally {
        document.getElementById("cargando").classList.add("d-none")
    }
}

function pintarResumen(periodo, matricula) {
    const items = matricula ? matricula.items : []
    const confirmadas = items.filter((item) => item.status === "confirmed")
    const seleccionadas = items.filter((item) => item.status === "selected")
    const creditos = matricula ? matricula.totalCredits : 0

    document.getElementById("periodoNombre").textContent = periodo.name
    document.getElementById("periodoFechas").innerHTML = `
        Matrícula hasta el ${escaparHtml(formatearFecha(periodo.enrollmentEnd))}<br />
        Retiros hasta el ${escaparHtml(formatearFecha(periodo.withdrawalDeadline))}`

    const porcentaje = Math.min(100, Math.round((creditos * 100) / periodo.maxCredits))
    document.getElementById("creditos").textContent = `${creditos} / ${periodo.maxCredits}`
    document.getElementById("barraCreditos").style.width = `${porcentaje}%`

    document.getElementById("confirmadas").textContent = confirmadas.length
    document.getElementById("seleccionadas").textContent = seleccionadas.length

    document.getElementById("vacio").classList.toggle("d-none", confirmadas.length > 0)
    document.getElementById("listaAsignaturas").innerHTML = confirmadas.map(crearAsignatura).join("")

    document.getElementById("contenido").classList.remove("d-none")
}

function crearAsignatura(item) {
    // Si la asignatura o la sección ya no existen
    const asignatura = item.subjectId || { code: "—", name: "Asignatura no disponible" }
    const seccion = item.sectionId

    const detalle = seccion
        ? `Sección ${seccion.sectionCode} · ${formatearHorario(seccion.schedule)} · Aula ${seccion.classroom || "—"}`
        : "Sección no disponible"

    return `
    <div class="item-card d-flex justify-content-between align-items-center gap-3">
      <div>
        <div class="fw-semibold">${escaparHtml(asignatura.code)} ${escaparHtml(asignatura.name)}</div>
        <div class="small text-secondary">${escaparHtml(detalle)}</div>
      </div>
      <span class="badge text-bg-light border">${escaparHtml(item.credits)} créditos</span>
    </div>`
}