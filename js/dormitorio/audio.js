
let contextoAudio = null;
let analizador = null;
let flujoAudio = null;
let datos = null;

let activo = false;
let animacion = null;

let cantidadAplausos = 0;
let ultimoAplauso = 0;
let temporizador = null;
let sonidoAlto = false;
let rmsAnterior = 0;

const intervaloAplausos = 600;
const tiempoRebote = 180;

const nivelAudio = document.getElementById("nivel-audio");
const estado = document.getElementById("estado-microfono");
const sensibilidad = document.getElementById("sensibilidad");

export async function iniciarAudio(procesarComando) {

    if (activo) return;

    flujoAudio = await navigator.mediaDevices.getUserMedia({
        audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false
        }
    });

    contextoAudio = new (
        window.AudioContext || window.webkitAudioContext
    )();

    await contextoAudio.resume();

    analizador = contextoAudio.createAnalyser();

    analizador.fftSize = 1024;

    const entrada = contextoAudio.createMediaStreamSource(
        flujoAudio
    );

    entrada.connect(analizador);

    datos = new Float32Array(analizador.fftSize);

    activo = true;

    estado.textContent = "Escuchando aplausos...";

    detectarSonidos(procesarComando);
}

function detectarSonidos(procesarComando) {

    if (!activo) return;

    analizador.getFloatTimeDomainData(datos);

    let suma = 0;
    let pico = 0;
    let cruces = 0;

    for (let i = 0; i < datos.length; i++) {

        suma += datos[i] * datos[i];

        pico = Math.max(pico, Math.abs(datos[i]));

        if (i > 0 && datos[i] * datos[i - 1] < 0) {
            cruces++;
        }
    }

    const rms = Math.sqrt(suma / datos.length);

    const umbral = Number(sensibilidad.value);

    const intensidad = Math.min(100, rms * 500);

    nivelAudio.style.width = `${intensidad}%`;

    const ahora = performance.now();

    const factorPico = pico / Math.max(rms, 0.0001);

    const tasaCruces = cruces / datos.length;

    const ataqueRapido = rms > rmsAnterior * 1.4;

    const posibleAplauso =
        rms > umbral &&
        factorPico > 2 &&
        tasaCruces > 0.05 &&
        ataqueRapido;

    if (
        posibleAplauso &&
        !sonidoAlto &&
        ahora - ultimoAplauso > tiempoRebote
    ) {

        sonidoAlto = true;

        ultimoAplauso = ahora;

        cantidadAplausos++;

        estado.textContent =
            `Aplausos detectados: ${cantidadAplausos}`;

        clearTimeout(temporizador);

        temporizador = setTimeout(() => {

            if (cantidadAplausos === 1) {

                procesarComando("LUZ_ON", "Un aplauso");

            } else if (cantidadAplausos === 2) {

                procesarComando("LUZ_OFF", "Dos aplausos");

            }

            cantidadAplausos = 0;

            estado.textContent = "Escuchando aplausos...";

        }, intervaloAplausos);
    }

    if (rms < umbral * 0.5) {
        sonidoAlto = false;
    }

    rmsAnterior = rms;

    animacion = requestAnimationFrame(() => {
        detectarSonidos(procesarComando);
    });
}

export async function detenerAudio() {

    activo = false;

    cancelAnimationFrame(animacion);

    clearTimeout(temporizador);

    if (flujoAudio) {
        flujoAudio.getTracks().forEach(track => track.stop());
    }

    if (contextoAudio && contextoAudio.state !== "closed") {
        await contextoAudio.close();
    }

    cantidadAplausos = 0;
    sonidoAlto = false;
    rmsAnterior = 0;
    ultimoAplauso = 0;

    nivelAudio.style.width = "0%";

    estado.textContent = "Micrófono desactivado";
}
