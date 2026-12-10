
import {
    ejecutarDispositivo
} from "./dispositivos.js";

import {
    registrarAccion,
    limpiarHistorial
} from "./historial.js";

import {
    iniciarAudio,
    detenerAudio
} from "./audio.js";

import {
    iniciarGestos,
    detenerGestos,
    guardarMuestra,
    entrenarModelo,
    cargarModelo
} from "./gestos.js";

let camaraActiva = false;
let microfonoActivo = false;

/* Procesamiento central de comandos */

export function procesarComando(comando, origen = "Manual") {

    const resultado = ejecutarDispositivo(comando);

    if (resultado) {

        registrarAccion(resultado, origen);

        console.log(
            `[SmartHome IA] ${resultado} - ${origen}`
        );
    }
}

/* Controles manuales */

document.querySelectorAll("[data-comando]").forEach(boton => {

    boton.addEventListener("click", () => {

        procesarComando(
            boton.dataset.comando,
            "Control manual"
        );
    });
});

/* Control de cámara */

const botonCamara = document.getElementById("btn-camara");

botonCamara.addEventListener("click", async () => {

    botonCamara.disabled = true;

    try {

        if (!camaraActiva) {

            await iniciarGestos(procesarComando);

            camaraActiva = true;

            botonCamara.textContent = "Desactivar cámara";

            registrarAccion("Cámara activada", "Sistema");

        } else {

            await detenerGestos();

            camaraActiva = false;

            botonCamara.textContent = "Activar cámara";

            registrarAccion("Cámara desactivada", "Sistema");
        }

    } catch (error) {

        document.getElementById("estado-camara").textContent =
            "No se pudo activar la cámara: " + error.message;

    } finally {

        botonCamara.disabled = false;
    }
});

/* Control de micrófono */

const botonMicrofono = document.getElementById("btn-microfono");

botonMicrofono.addEventListener("click", async () => {

    botonMicrofono.disabled = true;

    try {

        if (!microfonoActivo) {

            await iniciarAudio(procesarComando);

            microfonoActivo = true;

            botonMicrofono.textContent = "Desactivar micrófono";

            registrarAccion("Micrófono activado", "Sistema");

        } else {

            await detenerAudio();

            microfonoActivo = false;

            botonMicrofono.textContent = "Activar micrófono";

            registrarAccion("Micrófono desactivado", "Sistema");
        }

    } catch (error) {

        await detenerAudio();

        document.getElementById("estado-microfono").textContent =
            "Error de micrófono: " + error.message;

    } finally {

        botonMicrofono.disabled = false;
    }
});

/* Capturar muestras para TensorFlow.js */

["arriba", "abajo", "neutral"].forEach(etiqueta => {

    document.getElementById(
        `muestra-${etiqueta}`
    ).addEventListener("click", () => {

        const guardado = guardarMuestra(etiqueta);

        if (!guardado) {

            document.getElementById("estado-modelo").textContent =
                "Activa la cámara y muestra tu mano.";

        } else {

            document.getElementById("estado-modelo").textContent =
                `Muestra de ${etiqueta} guardada`;
        }
    });
});

/* Entrenamiento */

const botonEntrenar = document.getElementById("btn-entrenar");

botonEntrenar.addEventListener("click", async () => {

    botonEntrenar.disabled = true;

    try {

        await entrenarModelo();

    } finally {

        botonEntrenar.disabled = false;
    }
});

/* Limpiar historial */

document.getElementById(
    "limpiar-historial"
).addEventListener("click", limpiarHistorial);

/* Inicialización */

async function iniciarSistema() {

    registrarAccion(
        "Dormitorio inteligente iniciado",
        "Sistema"
    );

    if (typeof tf !== "undefined") {

        await cargarModelo();

    } else {

        document.getElementById("estado-modelo").textContent =
            "TensorFlow.js no pudo cargarse";
    }
}

iniciarSistema();
