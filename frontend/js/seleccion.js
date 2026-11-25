if (exigirSesion()) {
    pintarNavbar("seleccion")
    cargarSeleccion()
}

// Pide la matrícula y la revisión de reglas, y dibuja la pantalla
async function cargarSeleccion() {
    document.getElementById("alertArea").innerHTML = ""

    try {
        const [miMatricula, revision] = await Promise.all([
            peticion("/enrollments/me"),
            peticion("/enrollments/selection/check"),
        ])

        pintarPantalla(miMatricula, revision)

    } catch (error) {
        mostrarAlerta("alertArea", error.message)
    } finally {
        document.getElementById("cargando").classList.add("d-none")
    }
}

function pintarPantalla(miMatricula, revision) {
    const { periodo, matricula } = miMatricula
    const items = matricula ? matricula.items : []

    const seleccionadas = items.filter((item) => item.status === "selected")
    const confirmadas = items.filter((item) => item.status === "confirmed")

    document.getElementById("periodoTexto").textContent =
        `${periodo.name} · matrícula hasta el ${new Date(periodo.enrollmentEnd).toLocaleDateString("es-HN")}`

    pintarCreditos(revision.resumen)

    // Los conflictos de cada sección se agrupan por su id. Los generales no tienen sección
    const porSeccion = {}
    const generales = []

    for (const conflicto of revision.conflictos) {
        if (conflicto.sectionId) {
            porSeccion[conflicto.sectionId] = porSeccion[conflicto.sectionId] || []
            porSeccion[conflicto.sectionId].push(conflicto.mensaje)
        } else {
            generales.push(conflicto.mensaje)
        }
    }

    document.getElementById("conflictosGenerales").innerHTML = generales
        .map((mensaje) => `<div class="alert alert-danger">${escaparHtml(mensaje)}</div>`)
        .join("")

    const listaSeleccion = document.getElementById("listaSeleccion")
    listaSeleccion.innerHTML = seleccionadas.length === 0
        ? `<div class="content-panel text-center text-secondary">
             Aún no has seleccionado asignaturas.
             <a href="explorar.html">Ir a Explorar</a>
           </div>`
        : seleccionadas.map((item) => crearItem(item, porSeccion[item.sectionId._id] || [], true)).join("")

    const listaConfirmadas = document.getElementById("listaConfirmadas")
    listaConfirmadas.innerHTML = confirmadas.length === 0
        ? '<div class="content-panel text-center text-secondary">Todavía no tienes asignaturas matriculadas.</div>'
        : confirmadas.map((item) => crearItem(item, [], false)).join("")

    document.getElementById("botonConfirmar").disabled = !revision.valida
    document.getElementById("contenido").classList.remove("d-none")
}

function pintarCreditos(resumen) {
    const { creditosConfirmados, creditosSeleccionados, creditosTotales, maximoCreditos } = resumen
    const porcentaje = Math.min(100, Math.round((creditosTotales / maximoCreditos) * 100))
    const excedido = creditosTotales > maximoCreditos

    document.getElementById("creditosTexto").textContent = `${creditosTotales} / ${maximoCreditos}`

    const barra = document.getElementById("creditosBarra")
    barra.style.width = `${porcentaje}%`
    barra.className = `progress-bar ${excedido ? "bg-danger" : ""}`

    document.getElementById("creditosDetalle").textContent =
        `${creditosConfirmados} matriculados + ${creditosSeleccionados} por confirmar`
}

// Una asignatura. Si es de la selección, lleva el botón para quitarla y sus conflictos
function crearItem(item, conflictos, esSeleccion) {
    const seccion = item.sectionId
    const asignatura = item.subjectId

    const docente = seccion.teacherId
        ? `${seccion.teacherId.firstName} ${seccion.teacherId.lastName}`
        : "Por asignar"

    const listaConflictos = conflictos.length > 0
        ? `<ul class="lista-conflictos">${conflictos.map((c) => `<li><i class="bi bi-exclamation-circle me-1"></i>${escaparHtml(c)}</li>`).join("")}</ul>`
        : ""

    const boton = esSeleccion
        ? `<button class="btn btn-outline-danger btn-sm" onclick="quitarSeleccion('${seccion._id}')">
             <i class="bi bi-trash me-1"></i>Quitar
           </button>`
        : `<span class="badge text-bg-success">Matriculada</span>`

    return `
    <div class="item-card ${conflictos.length > 0 ? "con-conflicto" : ""}">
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
      ${listaConflictos}
      <div class="mt-3">${boton}</div>
    </div>`
}

async function quitarSeleccion(idSeccion) {
    try {
        await peticion(`/enrollments/selection/${idSeccion}`, "DELETE")

        mostrarToast("Sección quitada de tu selección")
        cargarSeleccion()

    } catch (error) {
        mostrarToast(error.message, "danger")
    }
}

async function confirmarMatricula() {
    const boton = document.getElementById("botonModalConfirmar")
    boton.disabled = true

    try {
        await peticion("/enrollments/confirm", "POST")

        bootstrap.Modal.getInstance(document.getElementById("modalConfirmar")).hide()
        mostrarToast("Matrícula confirmada correctamente")

    } catch (error) {
        bootstrap.Modal.getInstance(document.getElementById("modalConfirmar")).hide()
        mostrarToast(error.message, "danger")

    } finally {
        boton.disabled = false
        // En ambos casos se vuelve a pedir todo, así se ven los conflictos o la matrícula nueva
        cargarSeleccion()
    }
}