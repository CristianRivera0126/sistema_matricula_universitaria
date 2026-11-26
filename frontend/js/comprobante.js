if (exigirSesion()) {
    pintarNavbar("comprobante")
    cargarComprobante()
}

async function cargarComprobante() {
    try {
        // Los datos del estudiante y la matrícula vigente se piden al mismo tiempo
        const [perfil, miMatricula] = await Promise.all([
            peticion("/auth/perfil"),
            peticion("/enrollments/me"),
        ])

        const { periodo, matricula } = miMatricula

        // Solo cuentan las asignaturas vigentes
        const vigentes = matricula ? matricula.items.filter((item) => item.status === "confirmed") : []

        if (vigentes.length === 0) {
            document.getElementById("vacio").classList.remove("d-none")
            return
        }

        pintarComprobante(perfil, periodo, matricula, vigentes)

    } catch (error) {
        mostrarAlerta("alertArea", error.message)
    } finally {
        document.getElementById("cargando").classList.add("d-none")
    }
}

function pintarComprobante(perfil, periodo, matricula, vigentes) {
    document.getElementById("periodoComprobante").textContent = periodo.name
    document.getElementById("codigoComprobante").textContent = matricula.code

    document.getElementById("nombreEstudiante").textContent = `${perfil.firstName} ${perfil.lastName}`
    document.getElementById("cuentaEstudiante").textContent = perfil.accountNumber || "—"
    document.getElementById("carreraEstudiante").textContent = perfil.careerId ? perfil.careerId.name : "—"
    document.getElementById("fechaEmision").textContent = new Date().toLocaleDateString("es-HN")

    document.getElementById("filasComprobante").innerHTML = vigentes
        .map((item) => `
          <tr>
            <td>${escaparHtml(item.subjectId.code)}</td>
            <td>${escaparHtml(item.subjectId.name)}</td>
            <td>${escaparHtml(item.sectionId.sectionCode)}</td>
            <td>${escaparHtml(formatearHorario(item.sectionId.schedule))}</td>
            <td>${escaparHtml(item.sectionId.classroom || "—")}</td>
            <td class="text-end">${escaparHtml(item.credits)}</td>
          </tr>`)
        .join("")

    // El total se calcula con las asignaturas que se muestran
    const total = vigentes.reduce((suma, item) => suma + item.credits, 0)
    document.getElementById("totalCreditos").textContent = total

    document.getElementById("comprobante").classList.remove("d-none")
    document.getElementById("botonImprimir").disabled = false
}