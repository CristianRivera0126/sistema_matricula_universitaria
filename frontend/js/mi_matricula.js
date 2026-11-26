let seccionARetirar = null
let plazoVencido = false

if (exigirSesion()) {
    pintarNavbar("matricula")
    cargarMatricula()
}

async function cargarMatricula() {
    document.getElementById("alertArea").innerHTML = ""

    try {
        const { periodo, matricula } = await peticion("/enrollments/me")
        pintarMatricula(periodo, matricula)

    } catch (error) {
        mostrarAlerta("alertArea", error.message)
    } finally {
        document.getElementById("cargando").classList.add("d-none")
    }
}

function pintarMatricula(periodo, matricula) {
    const items = matricula ? matricula.items : []
    const matriculadas = items.filter((item) => item.status === "confirmed")
    const retiradas = items.filter((item) => item.status === "withdrawn")

    const limite = new Date(periodo.withdrawalDeadline)
    plazoVencido = new Date() > limite

    document.getElementById("periodoTexto").textContent = periodo.name

    document.getElementById("codigoMatricula").textContent = matricula ? matricula.code : "—"
    document.getElementById("creditosMatricula").textContent =
        `${matricula ? matricula.totalCredits : 0} / ${periodo.maxCredits}`
    document.getElementById("cantidadMatricula").textContent = matriculadas.length
    document.getElementById("fechaRetiro").textContent = limite.toLocaleDateString("es-HN")

    if (plazoVencido) {
        mostrarAlerta("alertArea", "El plazo de retiro de este período ya terminó.", "warning")
    }

    document.getElementById("listaMatriculadas").innerHTML = matriculadas.length === 0
        ? `<div class="content-panel text-center text-secondary">
             Todavía no tienes asignaturas matriculadas.
             <a href="seleccion.html">Ir a Mi selección</a>
           </div>`
        : matriculadas.map((item) => crearItem(item, true)).join("")

    document.getElementById("bloqueRetiradas").classList.toggle("d-none", retiradas.length === 0)
    document.getElementById("listaRetiradas").innerHTML = retiradas.map((item) => crearItem(item, false)).join("")

    document.getElementById("contenido").classList.remove("d-none")
}

function crearItem(item, activa) {
    const seccion = item.sectionId
    const asignatura = item.subjectId

    const docente = seccion.teacherId
        ? `${seccion.teacherId.firstName} ${seccion.teacherId.lastName}`
        : "Por asignar"

    let pie
    if (!activa) {
        const fecha = item.withdrawnAt ? new Date(item.withdrawnAt).toLocaleDateString("es-HN") : ""
        pie = `<span class="badge text-bg-secondary">Retirada ${escaparHtml(fecha)}</span>`
    } else {
        pie = `<button class="btn btn-outline-danger btn-sm" ${plazoVencido ? "disabled" : ""}
                 onclick="pedirRetiro('${seccion._id}', '${escaparHtml(asignatura.code)} · ${escaparHtml(asignatura.name)}')">
                 <i class="bi bi-box-arrow-left me-1"></i>Retirar
               </button>`
    }

    return `
    <div class="item-card ${activa ? "" : "retirada"}">
      <div class="d-flex justify-content-between align-items-start gap-2">
        <div>
          <span class="badge bg-primary-subtle text-primary-emphasis">${escaparHtml(asignatura.code)}</span>
          <h3 class="h6 fw-bold mt-2 mb-1">${escaparHtml(asignatura.name)}</h3>
        </div>
        <span class="badge text-bg-light">${escaparHtml(item.credits)} créditos</span>
      </div>
      <div class="small text-secondary">
        <div>Sección ${escaparHtml(seccion.sectionCode)} · ${escaparHtml(docente)}</div>
        <div><i class="bi bi-clock me-1"></i>${escaparHtml(formatearHorario(seccion.schedule))}</div>
        <div><i class="bi bi-geo-alt me-1"></i>${escaparHtml(seccion.classroom || "Sin aula")}</div>
      </div>
      <div class="mt-3">${pie}</div>
    </div>`
}

// Guarda la sección elegida y abre la ventana de confirmación
function pedirRetiro(idSeccion, nombre) {
    seccionARetirar = idSeccion
    document.getElementById("nombreRetiro").textContent = nombre

    new bootstrap.Modal(document.getElementById("modalRetiro")).show()
}

async function retirarAsignatura() {
    const boton = document.getElementById("botonModalRetiro")
    boton.disabled = true

    try {
        await peticion("/enrollments/withdraw", "POST", { sectionId: seccionARetirar })

        mostrarToast("Asignatura retirada correctamente")

    } catch (error) {
        mostrarToast(error.message, "danger")

    } finally {
        bootstrap.Modal.getInstance(document.getElementById("modalRetiro")).hide()
        boton.disabled = false
        seccionARetirar = null
        cargarMatricula()
    }
}