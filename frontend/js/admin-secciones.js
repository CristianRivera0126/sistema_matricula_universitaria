const NOMBRES_DIAS = ["", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"]

let secciones = []
let asignaturas = []
let docentes = []
let editandoId = null

if (exigirAdmin()) {
    pintarNavbar("secciones")
    iniciar()
}

async function iniciar() {
    try {
        const respuestas = await Promise.all([peticion("/admin/subjects"), peticion("/catalog/teachers")])
        asignaturas = respuestas[0]
        docentes = respuestas[1]

        llenarSelectores()
        await cargarSecciones()

    } catch (error) {
        mostrarAlerta("alertArea", error.message)
    } finally {
        document.getElementById("cargando").classList.add("d-none")
    }
}

// Llena el filtro de la pantalla y los selectores del formulario
function llenarSelectores() {
    const opcionesFiltro = asignaturas
        .map((a) => `<option value="${a._id}">${escaparHtml(a.code)} ${escaparHtml(a.name)}</option>`)
        .join("")
    document.getElementById("filtroAsignatura").innerHTML =
        '<option value="">Todas las asignaturas</option>' + opcionesFiltro

    // Solo se pueden crear secciones de asignaturas activas
    document.getElementById("secAsignatura").innerHTML = asignaturas
        .filter((a) => a.isActive)
        .map((a) => `<option value="${a._id}">${escaparHtml(a.code)} ${escaparHtml(a.name)}</option>`)
        .join("")

    document.getElementById("secDocente").innerHTML = docentes
        .map((d) => `<option value="${d._id}">${escaparHtml(d.firstName)} ${escaparHtml(d.lastName)}</option>`)
        .join("")
}

async function cargarSecciones() {
    const asignatura = document.getElementById("filtroAsignatura").value
    const ruta = asignatura ? `/admin/sections?subjectId=${asignatura}` : "/admin/sections"

    secciones = await peticion(ruta)
    pintarTabla()
}

async function cambiarFiltro() {
    try {
        await cargarSecciones()
    } catch (error) {
        mostrarAlerta("alertArea", error.message)
    }
}

function pintarTabla() {
    document.getElementById("vacio").classList.toggle("d-none", secciones.length > 0)
    document.getElementById("tablaSecciones").innerHTML = secciones.map(crearFila).join("")
}

function crearFila(seccion) {
    const activa = seccion.isActive
    const asignatura = seccion.subjectId || { code: "—", name: "" }
    const docente = seccion.teacherId ? `${seccion.teacherId.firstName} ${seccion.teacherId.lastName}` : "—"

    const ocupados = seccion.capacity - seccion.availableSeats
    const porcentaje = Math.round((ocupados * 100) / seccion.capacity)
    const color = porcentaje >= 100 ? "bg-danger" : porcentaje >= 80 ? "bg-warning" : "bg-success"

    return `
    <tr class="${activa ? "" : "text-secondary"}">
      <td>
        <div class="fw-semibold">${escaparHtml(asignatura.code)}</div>
        <div class="small text-secondary">${escaparHtml(asignatura.name)}</div>
      </td>
      <td>${escaparHtml(seccion.sectionCode)}</td>
      <td>${escaparHtml(docente)}</td>
      <td class="small">${escaparHtml(formatearHorario(seccion.schedule))}</td>
      <td>${escaparHtml(seccion.classroom || "—")}</td>
      <td>
        <div class="small mb-1">${ocupados} / ${seccion.capacity}</div>
        <div class="progress" style="height: 6px">
          <div class="progress-bar ${color}" style="width: ${porcentaje}%"></div>
        </div>
      </td>
      <td>
        <span class="badge ${activa ? "text-bg-success" : "text-bg-secondary"}">
          ${activa ? "Activa" : "Inactiva"}
        </span>
      </td>
      <td class="text-end text-nowrap">
        <button class="btn btn-sm btn-outline-primary" title="Editar" onclick="abrirModal('${seccion._id}')">
          <i class="bi bi-pencil"></i>
        </button>
        <button
          class="btn btn-sm ${activa ? "btn-outline-danger" : "btn-outline-success"}"
          title="${activa ? "Desactivar" : "Activar"}"
          onclick="cambiarEstado('${seccion._id}', ${!activa})"
        >
          <i class="bi ${activa ? "bi-slash-circle" : "bi-check-circle"}"></i>
        </button>
      </td>
    </tr>`
}

// ---------- Bloques de horario ----------

function opcionesDias(seleccionado) {
    let opciones = ""
    for (let dia = 1; dia <= 7; dia++) {
        opciones += `<option value="${dia}" ${dia === seleccionado ? "selected" : ""}>${NOMBRES_DIAS[dia]}</option>`
    }
    return opciones
}

function agregarBloque(dia = 1, inicio = "", fin = "") {
    const fila = document.createElement("div")
    fila.className = "row g-2 align-items-center mb-2 bloque-horario"
    fila.innerHTML = `
      <div class="col-5">
        <select class="form-select form-select-sm bloque-dia">${opcionesDias(dia)}</select>
      </div>
      <div class="col-3">
        <input type="time" class="form-control form-control-sm bloque-inicio" value="${inicio}" />
      </div>
      <div class="col-3">
        <input type="time" class="form-control form-control-sm bloque-fin" value="${fin}" />
      </div>
      <div class="col-1 text-end">
        <button type="button" class="btn btn-sm btn-outline-danger" title="Quitar bloque"
          onclick="this.closest('.bloque-horario').remove()">
          <i class="bi bi-x-lg"></i>
        </button>
      </div>`

    document.getElementById("bloques").appendChild(fila)
}

// Lee los bloques del formulario
function leerHorario() {
    const filas = [...document.querySelectorAll(".bloque-horario")]

    const horario = filas.map((fila) => ({
        day: Number(fila.querySelector(".bloque-dia").value),
        start: fila.querySelector(".bloque-inicio").value,
        end: fila.querySelector(".bloque-fin").value,
    }))

    const incompleto = horario.some((bloque) => bloque.start === "" || bloque.end === "")
    return horario.length === 0 || incompleto ? null : horario
}

// ---------- Formulario ----------

// Sin id abre el formulario para crea y con id para editar
function abrirModal(id = null) {
    editandoId = id
    document.getElementById("alertModal").innerHTML = ""
    document.getElementById("bloques").innerHTML = ""

    const actual = id ? secciones.find((s) => s._id === id) : null

    document.getElementById("modalTitulo").textContent = actual ? "Editar sección" : "Nueva sección"

    // La asignatura y el código no se pueden cambiar al editar
    document.getElementById("secAsignatura").disabled = actual !== null
    document.getElementById("secCodigo").disabled = actual !== null

    if (actual) {
        document.getElementById("secAsignatura").innerHTML =
            `<option>${escaparHtml(actual.subjectId.code)} ${escaparHtml(actual.subjectId.name)}</option>`
        document.getElementById("secCodigo").value = actual.sectionCode
        document.getElementById("secDocente").value = actual.teacherId ? actual.teacherId._id : ""
        document.getElementById("secAula").value = actual.classroom || ""
        document.getElementById("secCupo").value = actual.capacity

        for (const bloque of actual.schedule) {
            agregarBloque(bloque.day, minutosAHora(bloque.startMin), minutosAHora(bloque.endMin))
        }
    } else {
        llenarSelectores()
        document.getElementById("secCodigo").value = ""
        document.getElementById("secAula").value = ""
        document.getElementById("secCupo").value = ""
        agregarBloque()
    }

    bootstrap.Modal.getOrCreateInstance(document.getElementById("modalSeccion")).show()
}

async function guardar() {
    const horario = leerHorario()
    const cupo = Number(document.getElementById("secCupo").value)

    const datos = {
        teacherId: document.getElementById("secDocente").value,
        classroom: document.getElementById("secAula").value.trim(),
        capacity: cupo,
        schedule: horario,
    }

    if (!editandoId) {
        datos.subjectId = document.getElementById("secAsignatura").value
        datos.sectionCode = document.getElementById("secCodigo").value.trim()

        if (datos.subjectId === "" || datos.sectionCode === "") {
            mostrarAlerta("alertModal", "Elige la asignatura y escribe el código de la sección")
            return
        }
    }

    if (datos.teacherId === "") {
        mostrarAlerta("alertModal", "Elige un docente")
        return
    }

    if (!Number.isInteger(cupo) || cupo < 1) {
        mostrarAlerta("alertModal", "El cupo debe ser un número entero mayor que 0")
        return
    }

    if (horario === null) {
        mostrarAlerta("alertModal", "Agrega al menos un bloque de horario con hora de inicio y de fin")
        return
    }

    const boton = document.getElementById("btnGuardar")
    boton.disabled = true

    try {
        if (editandoId) {
            await peticion(`/admin/sections/${editandoId}`, "PUT", datos)
        } else {
            await peticion("/admin/sections", "POST", datos)
        }

        bootstrap.Modal.getOrCreateInstance(document.getElementById("modalSeccion")).hide()
        mostrarToast(editandoId ? "Sección actualizada" : "Sección creada")
        await cargarSecciones()

    } catch (error) {
        const detalle = Array.isArray(error.detalle) ? `: ${error.detalle.join(", ")}` : ""
        mostrarAlerta("alertModal", error.message + detalle)
    } finally {
        boton.disabled = false
    }
}

// Desactivar pide confirmacion
async function cambiarEstado(id, activar) {
    if (!activar && !confirm("¿Desactivar esta sección? Dejará de aparecer para los estudiantes.")) {
        return
    }

    try {
        if (activar) {
            await peticion(`/admin/sections/${id}`, "PUT", { isActive: true })
        } else {
            await peticion(`/admin/sections/${id}`, "DELETE")
        }

        mostrarToast(activar ? "Sección activada" : "Sección desactivada")
        await cargarSecciones()

    } catch (error) {
        mostrarAlerta("alertArea", error.message)
    }
}