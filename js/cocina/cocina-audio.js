
/* ==========================================
   SMARTHOME IA - RECONOCIMIENTO DE AUDIO
   DETECCION DE APLAUSOS
========================================== */

const startMicBtn = document.getElementById("startMicBtn");
const stopMicBtn = document.getElementById("stopMicBtn");

const audioStatus = document.getElementById("audioStatus");
const audioDot = document.getElementById("audioDot");

const clapSensitivity = document.getElementById("clapSensitivity");
const sensitivityValue = document.getElementById("sensitivityValue");

const audioFeedback = document.getElementById("audioFeedback");

let audioContext = null;
let microphoneStream = null;
let microphoneSource = null;
let audioAnalyser = null;

let microphoneActive = false;
let detectorReady = true;

let audioAnimation = null;
let clapTimer = null;
let lastClapTime = 0;

// Actualizar estado del microfono
function updateAudioStatus(message, active) {

    audioStatus.textContent = message;

    audioDot.classList.toggle(
        "is-active",
        active
    );
}

// Actualizar sensibilidad
clapSensitivity.addEventListener("input", () => {

    sensitivityValue.textContent =
        `${clapSensitivity.value}%`;

});

// Procesar un aplauso
function detectKitchenClap() {

    const now = Date.now();

    // Evitar registrar varias veces el mismo sonido
    if (now - lastClapTime < 230) {
        return;
    }

    lastClapTime = now;

    audioFeedback.textContent =
        "👏 Aplauso detectado. Esperando segundo sonido...";

    if (clapTimer !== null) {

        // Dos aplausos: apagar luz
        clearTimeout(clapTimer);

        clapTimer = null;

        window.CocinaApp.executeCommand(
            "light-off",
            "Dos aplausos"
        );

        audioFeedback.textContent =
            "👏👏 Dos aplausos: luz apagada.";

    } else {

        // Un aplauso: esperar 550 ms para comprobar si llega otro
        clapTimer = window.setTimeout(() => {

            window.CocinaApp.executeCommand(
                "light-on",
                "Un aplauso"
            );

            clapTimer = null;

            audioFeedback.textContent =
                "👏 Un aplauso: luz encendida.";

        }, 550);

    }
}

// Analizar la senal del microfono
function analyseKitchenAudio() {

    if (!microphoneActive || !audioAnalyser) {
        return;
    }

    const audioData = new Float32Array(
        audioAnalyser.fftSize
    );

    audioAnalyser.getFloatTimeDomainData(audioData);

    let sum = 0;
    let peak = 0;

    // Calcular intensidad del sonido
    for (let i = 0; i < audioData.length; i++) {

        const value = audioData[i];

        sum += value * value;

        peak = Math.max(
            peak,
            Math.abs(value)
        );

    }

    const rms = Math.sqrt(
        sum / audioData.length
    );

    // Ajustar el umbral con la sensibilidad
    const sensitivity = Number(clapSensitivity.value);

    // Un valor mayor significa mas sensibilidad
    const threshold =
        0.16 - (sensitivity / 30) * 0.13;

    // Reactivar detector cuando vuelve el silencio
    if (rms < threshold * 0.45) {
        detectorReady = true;
    }

    // Identificar un sonido fuerte y repentino
    if (
        detectorReady &&
        rms > threshold &&
        peak > Math.max(0.15, threshold * 1.7)
    ) {

        detectorReady = false;

        detectKitchenClap();
    }

    audioAnimation = requestAnimationFrame(
        analyseKitchenAudio
    );
}

// Iniciar microfono
async function startKitchenMicrophone() {

    startMicBtn.disabled = true;

    updateAudioStatus(
        "Solicitando permiso...",
        false
    );

    try {

        if (!navigator.mediaDevices?.getUserMedia) {
            throw new Error(
                "El navegador necesita HTTPS o localhost para utilizar el microfono."
            );
        }

        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

        if (!AudioContextClass) {
            throw new Error(
                "Este navegador no admite Web Audio API."
            );
        }

        // Solicitar permiso
        microphoneStream =
            await navigator.mediaDevices.getUserMedia({

                audio: {
                    echoCancellation: false,
                    noiseSuppression: false,
                    autoGainControl: false
                }

            });

        // Crear contexto de audio
        audioContext = new AudioContextClass();

        if (audioContext.state === "suspended") {
            await audioContext.resume();
        }

        microphoneSource =
            audioContext.createMediaStreamSource(
                microphoneStream
            );

        audioAnalyser = audioContext.createAnalyser();

        audioAnalyser.fftSize = 2048;
        audioAnalyser.smoothingTimeConstant = 0;

        // Conectar fuente con analizador
        microphoneSource.connect(audioAnalyser);

        microphoneActive = true;
        detectorReady = true;

        updateAudioStatus(
            "Micrófono activo",
            true
        );

        audioFeedback.textContent =
            "👏 Escuchando aplausos...";

        stopMicBtn.disabled = false;

        analyseKitchenAudio();

    } catch (error) {

        console.error(
            "Error al activar microfono:",
            error
        );

        updateAudioStatus(
            "Microfono desconectado",
            false
        );

        audioFeedback.textContent = error.message;

        startMicBtn.disabled = false;
        stopMicBtn.disabled = true;

        if (microphoneStream) {

            microphoneStream
                .getTracks()
                .forEach(track => track.stop());

            microphoneStream = null;
        }
    }
}

// Detener microfono
async function stopKitchenMicrophone() {

    microphoneActive = false;

    stopMicBtn.disabled = true;

    // Detener analisis
    if (audioAnimation !== null) {

        cancelAnimationFrame(audioAnimation);

        audioAnimation = null;
    }

    // Cancelar espera de aplausos
    if (clapTimer !== null) {

        clearTimeout(clapTimer);

        clapTimer = null;
    }

    // Cerrar microfono
    if (microphoneStream) {

        microphoneStream
            .getTracks()
            .forEach(track => track.stop());

        microphoneStream = null;
    }

    // Cerrar contexto de audio
    if (audioContext) {

        await audioContext.close().catch(error => {
            console.warn(error);
        });

        audioContext = null;
    }

    microphoneSource = null;
    audioAnalyser = null;

    detectorReady = true;
    lastClapTime = 0;

    updateAudioStatus(
        "Microfono desconectado",
        false
    );

    audioFeedback.textContent =
        "Activa el microfono para detectar aplausos.";

    startMicBtn.disabled = false;
    stopMicBtn.disabled = true;
}

// Conectar botones
startMicBtn.addEventListener(
    "click",
    startKitchenMicrophone
);

stopMicBtn.addEventListener(
    "click",
    stopKitchenMicrophone
);

console.log("Modulo de audio de cocina preparado.");
