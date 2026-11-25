let temporizador = null

if (exigirSesion()) {
    pintarNavbar("explorar")
    cargarAsignaturas("")
}

// Espera a que el usuario deje de escribir para no llamar a la API en cada tecla
function buscar() {
    clearTimeout(temporizador)

    temporizador = setTimeout(function () {
        cargarAsignaturas(document.getElementById("busqueda").value.trim())
    }, 300)
}

async function cargarAsignaturas(texto) {
    const lista = document.getElementById("listaAsignaturas")
    const cargando = document.getElementById("cargando")
    const vacio = document.getElementById("vacio")

    document.getElementById("alertArea").innerHTML = ""
    vacio.classList.add("d-none")
    cargando.classList.remove("d-none")
    lista.innerHTML = ""

    try {
        const asignaturas = await peticion(`/catalog/subjects?q=${encodeURIComponent(texto)}`)

        if (asignaturas.length === 0) {
            vacio.classList.remove("d-none")
        }

        for (const asignatura of asignaturas) {
            lista.innerHTML += crearTarjeta(asignatura)
        }

    } catch (error) {
        mostrarAlerta("alertArea", error.message)
    } finally {
        cargando.classList.add("d-none")
    }
}

function crearTarjeta(asignatura) {
    const prerrequisitos = asignatura.prerequisiteIds.length > 0
        ? asignatura.prerequisiteIds.map((p) => escaparHtml(p.code)).join(", ")
        : "Ninguno"

    return `
    <div class="col-12 col-md-6">
      <div class="content-panel h-100">
        <div class="d-flex justify-content-between align-items-start mb-1">
          <div>
            <span class="badge bg-primary-subtle text-primary-emphasis">${escaparHtml(asignatura.code)}</span>
            <h2 class="h5 fw-bold mt-2 mb-1">${escaparHtml(asignatura.name)}</h2>
          </div>
          <span class="badge text-bg-light">${escaparHtml(asignatura.credits)} créditos</span>
        </div>
        <p class="small text-secondary mb-3">Prerrequisitos: ${prerrequisitos}</p>

        <button class="btn btn-outline-primary btn-sm" onclick="verSecciones('${asignatura._id}')">
          <i class="bi bi-calendar3 me-1"></i> Ver secciones
        </button>

        <div id="secciones-${asignatura._id}" class="mt-3 d-none"></div>
      </div>
    </div>`
}

// Muestra u oculta las secciones de una asignatura. Se piden a la API solo la primera vez
async function verSecciones(idAsignatura) {
    const contenedor = document.getElementById(`secciones-${idAsignatura}`)

    if (contenedor.dataset.cargado === "si") {
        contenedor.classList.toggle("d-none")
        return
    }

    contenedor.classList.remove("d-none")
    contenedor.textContent = "Cargando secciones..."

    try {
        const secciones = await peticion(`/catalog/sections?subjectId=${idAsignatura}`)

        if (secciones.length === 0) {
            contenedor.textContent = "No hay secciones abiertas para esta asignatura."
        } else {
            contenedor.innerHTML = secciones.map(crearSeccion).join("")
        }

        contenedor.dataset.cargado = "si"

    } catch (error) {
        contenedor.textContent = error.message
    }
}

function crearSeccion(seccion) {
    const docente = seccion.teacherId
        ? `${seccion.teacherId.firstName} ${seccion.teacherId.lastName}`
        : "Por asignar"

    const hayCupo = seccion.availableSeats > 0
    const etiquetaCupos = hayCupo
        ? `<span class="badge text-bg-success">${seccion.availableSeats} cupos</span>`
        : `<span class="badge text-bg-danger">Sin cupo</span>`

    return `
    <div class="border rounded-3 p-3 mb-2">
      <div class="d-flex justify-content-between align-items-center">
        <strong>Sección ${escaparHtml(seccion.sectionCode)}</strong>
        ${etiquetaCupos}
      </div>
      <div class="small text-secondary mt-1">
        <div><i class="bi bi-person me-1"></i>${escaparHtml(docente)}</div>
        <div><i class="bi bi-clock me-1"></i>${escaparHtml(formatearHorario(seccion.schedule))}</div>
        <div><i class="bi bi-geo-alt me-1"></i>${escaparHtml(seccion.classroom || "Sin aula")}</div>
      </div>
      <button class="btn btn-primary btn-sm mt-2" onclick="agregarASeleccion('${seccion._id}', this)" ${hayCupo ? "" : "disabled"}>
        <i class="bi bi-plus-lg me-1"></i>Agregar a mi selección
      </button>
    </div>`
}

// Agrega la sección a la selección provisional. No reserva cupo: eso ocurre al confirmar
async function agregarASeleccion(idSeccion, boton) {
    boton.disabled = true

    try {
        await peticion("/enrollments/selection", "POST", { sectionId: idSeccion })

        mostrarToast("Sección agregada a tu selección")
        boton.innerHTML = '<i class="bi bi-check-lg me-1"></i>En tu selección'

    } catch (error) {
        mostrarToast(error.message, "danger")
        boton.disabled = false
    }
}