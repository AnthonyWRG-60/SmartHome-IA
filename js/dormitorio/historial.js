
const tabla = document.getElementById("historial");

const historial = [];

export function registrarAccion(accion, origen) {

    const hora = new Date().toLocaleTimeString("es-PE");

    historial.unshift({
        hora,
        accion,
        origen
    });

    if (historial.length > 50) {
        historial.pop();
    }

    mostrarHistorial();
}

function mostrarHistorial() {

    tabla.replaceChildren();

    historial.forEach(registro => {

        const fila = document.createElement("tr");

        [
            registro.hora,
            registro.accion,
            registro.origen
        ].forEach(valor => {

            const celda = document.createElement("td");

            celda.textContent = valor;

            fila.appendChild(celda);
        });

        tabla.appendChild(fila);
    });
}

export function limpiarHistorial() {

    historial.length = 0;

    mostrarHistorial();
}
