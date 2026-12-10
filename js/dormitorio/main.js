
import { ejecutarDispositivo } from "./dispositivos.js";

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

function procesarComando(comando) {
    ejecutarDispositivo(comando);
}

// Controles manuales

document.querySelectorAll("[data-comando]").forEach(boton => {
    boton.addEventListener("click", () => {
        procesarComando(boton.dataset.comando);
    });
});

// Cámara

const btnCamara = document.getElementById("btn-camara");

btnCamara.addEventListener("click", async () => {
    btnCamara.disabled = true;

    try {
        if (!camaraActiva) {
            await iniciarGestos(procesarComando);

            camaraActiva = true;
            btnCamara.textContent = "Desactivar cámara";

        } else {
            await detenerGestos();

            camaraActiva = false;
            btnCamara.textContent = "Activar cámara";
        }

    } catch (error) {
        console.error(error);

        document.getElementById("estado-camara").textContent =
            "Error de cámara: " + error.message;

    } finally {
        btnCamara.disabled = false;
    }
});

// Micrófono

const btnMicrofono = document.getElementById("btn-microfono");

btnMicrofono.addEventListener("click", async () => {
    btnMicrofono.disabled = true;

    try {
        if (!microfonoActivo) {
            await iniciarAudio(procesarComando);

            microfonoActivo = true;
            btnMicrofono.textContent = "Desactivar micrófono";

        } else {
            await detenerAudio();

            microfonoActivo = false;
            btnMicrofono.textContent = "Activar micrófono";
        }

    } catch (error) {
        console.error(error);

        await detenerAudio();

        microfonoActivo = false;
        btnMicrofono.textContent = "Activar micrófono";

        document.getElementById("estado-microfono").textContent =
            "Error de micrófono: " + error.message;

    } finally {
        btnMicrofono.disabled = false;
    }
});

// Captura de muestras

const estadoModelo = document.getElementById("estado-modelo");

["arriba", "abajo", "neutral"].forEach(etiqueta => {

    const boton = document.getElementById(`muestra-${etiqueta}`);

    boton.addEventListener("click", () => {

        if (guardarMuestra(etiqueta)) {

            estadoModelo.textContent =
                `Muestra de ${etiqueta} guardada`;

        } else {

            estadoModelo.textContent =
                "Activa la cámara y muestra tu mano.";
        }
    });
});

// Entrenamiento del modelo

const btnEntrenar = document.getElementById("btn-entrenar");

btnEntrenar.addEventListener("click", async () => {

    btnEntrenar.disabled = true;

    try {
        await entrenarModelo();

    } catch (error) {
        console.error(error);

        estadoModelo.textContent =
            "Error de entrenamiento: " + error.message;

    } finally {
        btnEntrenar.disabled = false;
    }
});

// Cargar modelo previamente entrenado

if (typeof tf !== "undefined") {
    cargarModelo();
} else {
    estadoModelo.textContent = "TensorFlow.js no pudo cargarse";
}
