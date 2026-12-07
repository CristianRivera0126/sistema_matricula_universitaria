let asignaturas = []
let carreras = []
let editandoId = null
let temporizador = null

if (exigirAdmin()) {
    pintarNavbar("asignaturas")
    iniciar()
}

async function iniciar() {
    try {
        carreras = await peticion("/catalog/careers")
        await cargarAsignaturas()

    } catch (error) {
        mostrarAlerta("alertArea", error.message)
    } finally {
        document.getElementById("cargando").classList.add("d-none")
    }
}

// Trae las asignaturas, filtradas por la búsqueda
async function cargarAsignaturas() {
    const texto = document.getElementById("busqueda").value.trim()
    const ruta = texto ? `/admin/subjects?q=${encodeURIComponent(texto)}` : "/admin/subjects"

    asignaturas = await peticion(ruta)
    pintarTabla()
}

// Espera a que el usuario deje de escribir para buscar
function buscar() {
    clearTimeout(temporizador)

    temporizador = setTimeout(async function () {
        try {
            await cargarAsignaturas()
        } catch (error) {
            mostrarAlerta("alertArea", error.message)
        }
    }, 300)
}

function pintarTabla() {
    document.getElementById("vacio").classList.toggle("d-none", asignaturas.length > 0)
    document.getElementById("tablaAsignaturas").innerHTML = asignaturas.map(crearFila).join("")
}

function crearFila(asignatura) {
    const activa = asignatura.isActive
    const carrerasTexto = (asignatura.careerIds || []).map((c) => c.code).join(", ") || "—"
    const prerrequisitos = (asignatura.prerequisiteIds || []).map((p) => p.code).join(", ") || "—"

    return `
    <tr class="${activa ? "" : "text-secondary"}">
      <td class="fw-semibold">${escaparHtml(asignatura.code)}</td>
      <td>${escaparHtml(asignatura.name)}</td>
      <td class="text-center">${escaparHtml(asignatura.credits)}</td>
      <td>${escaparHtml(carrerasTexto)}</td>
      <td>${escaparHtml(prerrequisitos)}</td>
      <td>
        <span class="badge ${activa ? "text-bg-success" : "text-bg-secondary"}">
          ${activa ? "Activa" : "Inactiva"}
        </span>
      </td>
      <td class="text-end text-nowrap">
        <button class="btn btn-sm btn-outline-primary" title="Editar" onclick="abrirModal('${asignatura._id}')">
          <i class="bi bi-pencil"></i>
        </button>
        <button
          class="btn btn-sm ${activa ? "btn-outline-danger" : "btn-outline-success"}"
          title="${activa ? "Desactivar" : "Activar"}"
          onclick="cambiarEstado('${asignatura._id}', ${!activa})"
        >
          <i class="bi ${activa ? "bi-slash-circle" : "bi-check-circle"}"></i>
        </button>
      </td>
    </tr>`
}

// Dibuja una lista de casillas. "marcados" son los ids que deben aparecer seleccionados
function pintarChecks(idContenedor, opciones, marcados) {
    document.getElementById(idContenedor).innerHTML = opciones
        .map((opcion) => `
        <div class="form-check">
          <input class="form-check-input" type="checkbox" value="${opcion._id}"
            id="${idContenedor}-${opcion._id}" ${marcados.includes(opcion._id) ? "checked" : ""} />
          <label class="form-check-label" for="${idContenedor}-${opcion._id}">
            ${escaparHtml(opcion.code)} ${escaparHtml(opcion.name)}
          </label>
        </div>`)
        .join("")
}

function obtenerMarcados(idContenedor) {
    return [...document.querySelectorAll(`#${idContenedor} input:checked`)].map((casilla) => casilla.value)
}

// Sin id abre el formulario para crear y con id para editar
async function abrirModal(id = null) {
    editandoId = id
    document.getElementById("alertModal").innerHTML = ""

    const actual = id ? asignaturas.find((a) => a._id === id) : null

    document.getElementById("modalTitulo").textContent = actual ? "Editar asignatura" : "Nueva asignatura"
    document.getElementById("asigCodigo").value = actual ? actual.code : ""
    document.getElementById("asigNombre").value = actual ? actual.name : ""
    document.getElementById("asigCreditos").value = actual ? actual.credits : ""
    document.getElementById("asigDescripcion").value = actual && actual.description ? actual.description : ""

    try {
        // Para elegir prerrequisitos se necesita la lista completa
        const todas = await peticion("/admin/subjects")
        const posibles = todas.filter((a) => a._id !== id)

        pintarChecks("carrerasLista", carreras, actual ? actual.careerIds.map((c) => c._id) : [])
        pintarChecks("prereqLista", posibles, actual ? actual.prerequisiteIds.map((p) => p._id) : [])

        bootstrap.Modal.getOrCreateInstance(document.getElementById("modalAsignatura")).show()

    } catch (error) {
        mostrarAlerta("alertArea", error.message)
    }
}

async function guardar() {
    const datos = {
        code: document.getElementById("asigCodigo").value.trim(),
        name: document.getElementById("asigNombre").value.trim(),
        credits: Number(document.getElementById("asigCreditos").value),
        description: document.getElementById("asigDescripcion").value.trim(),
        careerIds: obtenerMarcados("carrerasLista"),
        prerequisiteIds: obtenerMarcados("prereqLista"),
    }

    if (datos.code === "" || datos.name === "") {
        mostrarAlerta("alertModal", "El código y el nombre son obligatorios")
        return
    }

    if (!Number.isInteger(datos.credits) || datos.credits < 1) {
        mostrarAlerta("alertModal", "Los créditos deben ser un número entero mayor que 0")
        return
    }

    const boton = document.getElementById("btnGuardar")
    boton.disabled = true

    try {
        if (editandoId) {
            await peticion(`/admin/subjects/${editandoId}`, "PUT", datos)
        } else {
            await peticion("/admin/subjects", "POST", datos)
        }

        bootstrap.Modal.getOrCreateInstance(document.getElementById("modalAsignatura")).hide()
        mostrarToast(editandoId ? "Asignatura actualizada" : "Asignatura creada")
        await cargarAsignaturas()

    } catch (error) {
        const detalle = Array.isArray(error.detalle) ? `: ${error.detalle.join(", ")}` : ""
        mostrarAlerta("alertModal", error.message + detalle)
    } finally {
        boton.disabled = false
    }
}

// Desactivar pide confirmación
async function cambiarEstado(id, activar) {
    if (!activar && !confirm("¿Desactivar esta asignatura? Dejará de aparecer en el catálogo de los estudiantes.")) {
        return
    }

    try {
        if (activar) {
            await peticion(`/admin/subjects/${id}`, "PUT", { isActive: true })
        } else {
            await peticion(`/admin/subjects/${id}`, "DELETE")
        }

        mostrarToast(activar ? "Asignatura activada" : "Asignatura desactivada")
        await cargarAsignaturas()

    } catch (error) {
        mostrarAlerta("alertArea", error.message)
    }
}