let eventos = []

if (exigirSesion()) {
    pintarNavbar("historial")
    cargarHistorial()
}

async function cargarHistorial() {
    try {
        eventos = await peticion("/enrollments/history")
        filtrar("todos")

    } catch (error) {
        mostrarAlerta("alertArea", error.message)
    } finally {
        document.getElementById("cargando").classList.add("d-none")
    }
}

// Muestra todos los eventos o solo los de un tipo, y marca el botón activo
function filtrar(tipo) {
    for (const id of ["todos", "ENROLLED", "WITHDRAWN"]) {
        const boton = document.getElementById(`filtro-${id}`)
        boton.className = `btn btn-sm ${id === tipo ? "btn-primary" : "btn-outline-primary"}`
    }

    const visibles = tipo === "todos" ? eventos : eventos.filter((evento) => evento.type === tipo)

    document.getElementById("vacio").classList.toggle("d-none", visibles.length > 0)
    document.getElementById("listaEventos").innerHTML = visibles.map(crearEvento).join("")
}

function crearEvento(evento) {
    const matricula = evento.type === "ENROLLED"
    const signo = evento.creditsDelta > 0 ? "+" : ""

    // Si la asignatura o la sección ya no existen, no se rompe la pantalla
    const asignatura = evento.subjectId || { code: "—", name: "Asignatura eliminada" }
    const seccion = evento.sectionId ? evento.sectionId.sectionCode : "—"
    const periodo = evento.periodId ? evento.periodId.name : "—"

    return `
    <div class="item-card d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 gap-sm-3">
      <div class="d-flex align-items-center gap-3">
        <span class="evento-icono ${matricula ? "evento-matricula" : "evento-retiro"}">
          <i class="bi ${matricula ? "bi-plus-lg" : "bi-dash-lg"}"></i>
        </span>
        <div>
          <div class="fw-semibold">
            ${matricula ? "Matrícula" : "Retiro"} · ${escaparHtml(asignatura.code)} ${escaparHtml(asignatura.name)}
          </div>
          <div class="small text-secondary">
            Sección ${escaparHtml(seccion)} · ${escaparHtml(periodo)}
          </div>
          <div class="small text-secondary">
            ${escaparHtml(new Date(evento.occurredAt).toLocaleString("es-HN"))}
          </div>
        </div>
      </div>
      <span class="badge align-self-start align-self-sm-center ${matricula ? "text-bg-success" : "text-bg-danger"}">
        ${signo}${escaparHtml(evento.creditsDelta)} créditos
      </span>
    </div>`
}