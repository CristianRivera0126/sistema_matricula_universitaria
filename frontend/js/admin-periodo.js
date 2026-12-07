const ESTADOS_PERIODO = {
    open: { texto: "Abierto", clase: "text-bg-success" },
    closed: { texto: "Cerrado", clase: "text-bg-secondary" },
    planned: { texto: "Planificado", clase: "text-bg-info" },
}

let temporizador = null

if (exigirAdmin()) {
    pintarNavbar("periodo")
    iniciar()
}

async function iniciar() {
    try {
        await cargarTodo()
    } catch (error) {
        mostrarAlerta("alertArea", error.message)
    } finally {
        document.getElementById("cargando").classList.add("d-none")
    }
}

// Carga períodos y reportes
async function cargarTodo() {
    const respuestas = await Promise.all([
        peticion("/admin/periods"),
        peticion("/admin/reports/occupancy"),
        peticion("/admin/enrollments"),
        cargarEstudiantes(),
    ])

    pintarPeriodos(respuestas[0])
    pintarOcupacion(respuestas[1])
    pintarMatriculas(respuestas[2])
}

function formatearFecha(fecha) {
    return new Date(fecha).toLocaleDateString("es-HN")
}

// ---------- Períodos ----------

function pintarPeriodos(periodos) {
    document.getElementById("listaPeriodos").innerHTML = periodos.map(crearPeriodo).join("")
}

function crearPeriodo(periodo) {
    const estado = ESTADOS_PERIODO[periodo.status] || { texto: periodo.status, clase: "text-bg-secondary" }
    const abierto = periodo.status === "open"

    return `
    <div class="item-card d-flex flex-wrap justify-content-between align-items-center gap-3">
      <div>
        <div class="fw-semibold">
          ${escaparHtml(periodo.name)}
          <span class="badge ${estado.clase} ms-2">${estado.texto}</span>
        </div>
        <div class="small text-secondary">
          Matrícula: ${formatearFecha(periodo.enrollmentStart)} al ${formatearFecha(periodo.enrollmentEnd)}
          · Retiro hasta: ${formatearFecha(periodo.withdrawalDeadline)}
          · Máximo ${escaparHtml(periodo.maxCredits)} créditos
        </div>
      </div>
      <button
        class="btn btn-sm ${abierto ? "btn-outline-danger" : "btn-outline-success"}"
        onclick="cambiarEstado('${periodo._id}', '${abierto ? "closed" : "open"}')"
      >
        <i class="bi ${abierto ? "bi-lock" : "bi-unlock"} me-1"></i>${abierto ? "Cerrar período" : "Abrir período"}
      </button>
    </div>`
}

// Cerrar el período bloquea a los estudiantes
async function cambiarEstado(id, estado) {
    if (estado === "closed" && !confirm("¿Cerrar el período? Los estudiantes no podrán matricular ni retirar asignaturas.")) {
        return
    }

    try {
        await peticion(`/admin/periods/${id}/status`, "PUT", { status: estado })

        mostrarToast(estado === "open" ? "Período abierto" : "Período cerrado")
        await cargarTodo()

    } catch (error) {
        mostrarAlerta("alertArea", error.message)
    }
}

// ---------- Ocupación de cupos ----------

function colorOcupacion(porcentaje) {
    return porcentaje >= 100 ? "bg-danger" : porcentaje >= 80 ? "bg-warning" : "bg-success"
}

function pintarOcupacion(filas) {
    const cupos = filas.reduce((total, fila) => total + fila.capacity, 0)
    const ocupados = filas.reduce((total, fila) => total + fila.ocupados, 0)
    const llenas = filas.filter((fila) => fila.porcentaje >= 100).length
    const global = cupos > 0 ? Math.round((ocupados * 100) / cupos) : 0

    document.getElementById("resumenOcupacion").innerHTML = [
        ["Secciones", filas.length],
        ["Cupos ocupados", `${ocupados} / ${cupos}`],
        ["Ocupación general", `${global}%`],
        ["Secciones llenas", llenas],
    ]
        .map(([titulo, valor]) => `
        <div class="col-6 col-md-3">
          <div class="content-panel text-center">
            <div class="small text-secondary">${titulo}</div>
            <div class="h4 fw-bold mb-0">${escaparHtml(valor)}</div>
          </div>
        </div>`)
        .join("")

    document.getElementById("vacioOcupacion").classList.toggle("d-none", filas.length > 0)
    document.getElementById("tablaOcupacion").innerHTML = filas
        .map((fila) => `
        <tr class="${fila.isActive ? "" : "text-secondary"}">
          <td>
            <div class="fw-semibold">${escaparHtml(fila.subjectCode || "—")}</div>
            <div class="small text-secondary">${escaparHtml(fila.subjectName || "")}</div>
          </td>
          <td>${escaparHtml(fila.sectionCode)}</td>
          <td>${escaparHtml(fila.teacher || "—")}</td>
          <td class="text-center">${fila.capacity}</td>
          <td class="text-center">${fila.ocupados}</td>
          <td class="text-center">${fila.availableSeats}</td>
          <td>
            <div class="small mb-1">${fila.porcentaje}%</div>
            <div class="progress" style="height: 6px">
              <div class="progress-bar ${colorOcupacion(fila.porcentaje)}" style="width: ${fila.porcentaje}%"></div>
            </div>
          </td>
        </tr>`)
        .join("")
}

// ---------- Matrículas ----------

function pintarMatriculas(matriculas) {
    document.getElementById("vacioMatriculas").classList.toggle("d-none", matriculas.length > 0)

    document.getElementById("tablaMatriculas").innerHTML = matriculas
        .map((matricula) => {
            const estudiante = matricula.student
            const nombre = estudiante ? `${estudiante.firstName} ${estudiante.lastName}` : "—"
            const asignaturas = matricula.asignaturas
                .map((codigo) => `<span class="badge text-bg-light border me-1">${escaparHtml(codigo || "—")}</span>`)
                .join("")

            return `
            <tr>
              <td class="fw-semibold">${escaparHtml(matricula.code)}</td>
              <td>${escaparHtml(nombre)}</td>
              <td>${escaparHtml(estudiante ? estudiante.accountNumber : "—")}</td>
              <td class="text-center">${escaparHtml(matricula.totalCredits)}</td>
              <td>${asignaturas || '<span class="text-secondary">—</span>'}</td>
              <td class="text-center">${matricula.seleccionadas}</td>
            </tr>`
        })
        .join("")
}

// ---------- Estudiantes ----------

async function cargarEstudiantes() {
    const texto = document.getElementById("busquedaEstudiantes").value.trim()
    const ruta = texto ? `/admin/students?q=${encodeURIComponent(texto)}` : "/admin/students"

    const estudiantes = await peticion(ruta)
    pintarEstudiantes(estudiantes)
}

function pintarEstudiantes(estudiantes) {
    document.getElementById("vacioEstudiantes").classList.toggle("d-none", estudiantes.length > 0)

    document.getElementById("tablaEstudiantes").innerHTML = estudiantes
        .map((estudiante) => `
        <tr class="${estudiante.isActive ? "" : "text-secondary"}">
          <td class="fw-semibold">${escaparHtml(estudiante.firstName)} ${escaparHtml(estudiante.lastName)}</td>
          <td>${escaparHtml(estudiante.accountNumber || "—")}</td>
          <td>${escaparHtml(estudiante.email)}</td>
          <td>${escaparHtml(estudiante.careerId ? estudiante.careerId.name : "—")}</td>
          <td>
            <span class="badge ${estudiante.isActive ? "text-bg-success" : "text-bg-secondary"}">
              ${estudiante.isActive ? "Activo" : "Inactivo"}
            </span>
          </td>
        </tr>`)
        .join("")
}

// Espera a que el usuario deje de escribir antes de buscar
function buscarEstudiantes() {
    clearTimeout(temporizador)

    temporizador = setTimeout(async function () {
        try {
            await cargarEstudiantes()
        } catch (error) {
            mostrarAlerta("alertArea", error.message)
        }
    }, 300)
}