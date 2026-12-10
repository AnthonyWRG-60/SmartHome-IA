
/* ==========================================
   SMARTHOME IA - RECONOCIMIENTO DE GESTOS
   MEDIAPIPE HANDS
========================================== */

const cameraVideo = document.getElementById("cameraVideo");
const cameraCanvas = document.getElementById("cameraCanvas");
const cameraContext = cameraCanvas.getContext("2d");

const cameraFrame = document.getElementById("cameraFrame");

const startCameraBtn = document.getElementById("startCameraBtn");
const stopCameraBtn = document.getElementById("stopCameraBtn");

const cameraStatus = document.getElementById("cameraStatus");
const cameraDot = document.getElementById("cameraDot");

const gestureResult = document.getElementById("gestureResult");
const gestureHint = document.getElementById("gestureHint");

let handsModel = null;
let cameraController = null;

let cameraIsStarting = false;

let currentGesture = null;
let gestureStart = 0;
let lastGestureExecuted = null;

const GESTURE_DELAY = 700;

// Estado de camara
function updateCameraStatus(message, active) {

    cameraStatus.textContent = message;

    cameraDot.classList.toggle(
        "is-active",
        active
    );
}

// Distancia entre dos puntos de la mano
function distanceBetween(a, b) {

    return Math.hypot(
        a.x - b.x,
        a.y - b.y
    );
}

// Determinar si un dedo esta levantado
function isFingerUp(landmarks, tip, joint) {

    return landmarks[tip].y < landmarks[joint].y;
}

// Reconocer el gesto
function detectHandGesture(landmarks) {

    const indexUp = isFingerUp(landmarks, 8, 6);
    const middleUp = isFingerUp(landmarks, 12, 10);
    const ringUp = isFingerUp(landmarks, 16, 14);
    const pinkyUp = isFingerUp(landmarks, 20, 18);

    const palmDistance = distanceBetween(
        landmarks[0],
        landmarks[9]
    );

    const thumbIndexDistance = distanceBetween(
        landmarks[4],
        landmarks[8]
    );

    // Gesto OK
    const isOK =
        palmDistance > 0 &&
        thumbIndexDistance / palmDistance < 0.38 &&
        middleUp &&
        ringUp &&
        pinkyUp;

    if (isOK) {
        return "ok";
    }

    // Mano abierta
    if (
        indexUp &&
        middleUp &&
        ringUp &&
        pinkyUp
    ) {
        return "open";
    }

    // Dos dedos levantados
    if (
        indexUp &&
        middleUp &&
        !ringUp &&
        !pinkyUp
    ) {
        return "two";
    }

    // Puño cerrado
    if (
        !indexUp &&
        !middleUp &&
        !ringUp &&
        !pinkyUp
    ) {
        return "fist";
    }

    return null;
}

// Ejecutar accion del gesto reconocido
function executeHandAction(gesture) {

    const actions = {

        ok: {
            label: "👌 Gesto OK",
            hint: "Activando microondas",
            command: "microwave-on"
        },

        fist: {
            label: "✊ Puño cerrado",
            hint: "Desactivando microondas",
            command: "microwave-off"
        },

        two: {
            label: "✌️ Dos dedos",
            hint: "Abriendo puerta",
            command: "door-open"
        },

        open: {
            label: "🖐️ Mano abierta",
            hint: "Cerrando puerta",
            command: "door-close"
        }

    };

    const action = actions[gesture];

    if (!action) return;

    gestureResult.textContent = action.label;
    gestureHint.textContent = action.hint;

    window.CocinaApp.executeCommand(
        action.command,
        action.label
    );
}

// Evitar ejecuciones repetidas del mismo gesto
function processHandGesture(gesture) {

    const now = Date.now();

    if (gesture !== currentGesture) {

        currentGesture = gesture;
        gestureStart = now;

        if (!gesture) {

            lastGestureExecuted = null;

            gestureResult.textContent = "Esperando...";

            gestureHint.textContent =
                "Muestra tu mano frente a la camara.";
        }
    }

    if (!gesture) return;

    const elapsed = now - gestureStart;

    if (
        elapsed >= GESTURE_DELAY &&
        lastGestureExecuted !== gesture
    ) {

        executeHandAction(gesture);

        lastGestureExecuted = gesture;
    }
}

// Dibujar mano y puntos de deteccion
function handleHandResults(results) {

    const width = cameraVideo.videoWidth || 640;
    const height = cameraVideo.videoHeight || 480;

    if (cameraCanvas.width !== width) {
        cameraCanvas.width = width;
    }

    if (cameraCanvas.height !== height) {
        cameraCanvas.height = height;
    }

    cameraContext.clearRect(
        0,
        0,
        width,
        height
    );

    if (
        results.multiHandLandmarks &&
        results.multiHandLandmarks.length > 0
    ) {

        const landmarks = results.multiHandLandmarks[0];

        // Conexiones de los dedos
        if (window.drawConnectors && window.HAND_CONNECTIONS) {

            window.drawConnectors(
                cameraContext,
                landmarks,
                window.HAND_CONNECTIONS,
                {
                    color: "#20e89a",
                    lineWidth: 3
                }
            );
        }

        // Puntos de la mano
        if (window.drawLandmarks) {

            window.drawLandmarks(
                cameraContext,
                landmarks,
                {
                    color: "#18cbff",
                    lineWidth: 1,
                    radius: 3
                }
            );
        }

        const gesture = detectHandGesture(landmarks);

        processHandGesture(gesture);

    } else {

        processHandGesture(null);
    }
}

// Iniciar camara
async function startKitchenCamera() {

    if (cameraIsStarting || cameraController) return;

    cameraIsStarting = true;

    startCameraBtn.disabled = true;

    updateCameraStatus(
        "Conectando camara...",
        false
    );

    try {

        if (!navigator.mediaDevices?.getUserMedia) {
            throw new Error(
                "La camara necesita HTTPS o localhost."
            );
        }

        if (
            typeof window.Hands !== "function" ||
            typeof window.Camera !== "function"
        ) {
            throw new Error(
                "No se pudieron cargar las librerias MediaPipe. Comprueba Internet."
            );
        }

        // Crear modelo MediaPipe
        handsModel = new window.Hands({

            locateFile: (file) => {
                return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
            }

        });

        handsModel.setOptions({

            maxNumHands: 1,
            modelComplexity: 1,

            minDetectionConfidence: 0.7,
            minTrackingConfidence: 0.65

        });

        handsModel.onResults(handleHandResults);

        // Conectar camara
        cameraController = new window.Camera(cameraVideo, {

            onFrame: async () => {

                if (
                    handsModel &&
                    cameraVideo.readyState >= 2
                ) {

                    await handsModel.send({
                        image: cameraVideo
                    });

                }

            },

            width: 640,
            height: 480

        });

        await cameraController.start();

        cameraFrame.classList.add("camera-active");

        updateCameraStatus(
            "Camara activa",
            true
        );

        gestureResult.textContent = "Buscando mano...";

        gestureHint.textContent =
            "Prueba los gestos OK, punio, dos dedos y mano abierta.";

        stopCameraBtn.disabled = false;

    } catch (error) {

        console.error(error);

        updateCameraStatus(
            "Error de camara",
            false
        );

        gestureResult.textContent = "No se pudo iniciar";
        gestureHint.textContent = error.message;

        startCameraBtn.disabled = false;
        stopCameraBtn.disabled = true;

        if (cameraController) {
            cameraController.stop();
            cameraController = null;
        }

        if (handsModel) {
            await handsModel.close().catch(() => {});
            handsModel = null;
        }

    } finally {

        cameraIsStarting = false;
    }
}

// Detener camara
async function stopKitchenCamera() {

    stopCameraBtn.disabled = true;

    try {

        if (cameraController) {
            cameraController.stop();
            cameraController = null;
        }

        if (cameraVideo.srcObject) {

            cameraVideo.srcObject
                .getTracks()
                .forEach(track => track.stop());

            cameraVideo.srcObject = null;
        }

        if (handsModel) {
            await handsModel.close();
            handsModel = null;
        }

        cameraContext.clearRect(
            0,
            0,
            cameraCanvas.width,
            cameraCanvas.height
        );

        cameraFrame.classList.remove("camera-active");

        currentGesture = null;
        lastGestureExecuted = null;

        updateCameraStatus(
            "Camara desconectada",
            false
        );

        gestureResult.textContent = "Esperando...";

        gestureHint.textContent =
            "Activa la camara para comenzar.";

        startCameraBtn.disabled = false;

    } catch (error) {

        console.error("Error al detener camara:", error);

        startCameraBtn.disabled = false;

    } finally {

        stopCameraBtn.disabled = true;
    }
}

// Eventos
startCameraBtn.addEventListener("click", startKitchenCamera);
stopCameraBtn.addEventListener("click", stopKitchenCamera);

console.log("Modulo de gestos de cocina preparado.");
