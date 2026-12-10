
const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

const gestoTexto = document.getElementById("gesto-detectado");
const estadoCamara = document.getElementById("estado-camara");
const estadoModelo = document.getElementById("estado-modelo");

const etiquetas = ["arriba", "abajo", "neutral"];

const muestras = {
    arriba: [],
    abajo: [],
    neutral: []
};

let camara = null;
let manos = null;
let modelo = null;
let puntosActuales = null;

let activo = false;
let entrenando = false;
let procesar = null;

let posiciones = [];
let ultimoMovimiento = 0;

let gestoAnterior = "";
let repeticiones = 0;
let ultimoGesto = 0;

/* Inicialización de MediaPipe */

export async function iniciarGestos(procesarComando) {

    if (activo) return;

    procesar = procesarComando;

    manos = new Hands({
        locateFile: archivo =>
            `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${archivo}`
    });

    manos.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.7,
        minTrackingConfidence: 0.7
    });

    manos.onResults(procesarResultados);

    camara = new Camera(video, {

        onFrame: async () => {

            if (activo) {
                await manos.send({ image: video });
            }
        },

        width: 640,
        height: 480
    });

    activo = true;

    try {

        await camara.start();

        estadoCamara.textContent = "Cámara activa";

    } catch (error) {

        activo = false;

        await camara.stop();

        throw error;
    }
}

/* Dibujar los puntos de la mano */

function procesarResultados(resultados) {

    if (!activo) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.drawImage(
        resultados.image,
        0,
        0,
        canvas.width,
        canvas.height
    );

    if (!resultados.multiHandLandmarks?.length) {

        puntosActuales = null;
        posiciones = [];
        repeticiones = 0;
        gestoAnterior = "";

        gestoTexto.textContent = "Sin mano detectada";

        return;
    }

    puntosActuales = resultados.multiHandLandmarks[0];

    drawConnectors(
        ctx,
        puntosActuales,
        HAND_CONNECTIONS,
        {
            color: "#22c55e",
            lineWidth: 3
        }
    );

    drawLandmarks(
        ctx,
        puntosActuales,
        {
            color: "#ffffff",
            lineWidth: 1,
            radius: 3
        }
    );

    if (entrenando) return;

    const movimiento = detectarMovimiento(puntosActuales);

    if (movimiento) {

        gestoAnterior = "";
        repeticiones = 0;

        return;
    }

    const gesto = clasificarGesto(puntosActuales);

    confirmarGesto(gesto);
}

/* Normalizar las coordenadas */

function normalizarPuntos(puntos) {

    const muneca = puntos[0];

    const escala = Math.max(
        ...puntos.map(punto =>
            Math.hypot(
                punto.x - muneca.x,
                punto.y - muneca.y,
                punto.z - muneca.z
            )
        ),
        0.0001
    );

    return puntos.flatMap(punto => [

        (punto.x - muneca.x) / escala,

        (punto.y - muneca.y) / escala,

        (punto.z - muneca.z) / escala

    ]);
}

/* Capturar ejemplos de entrenamiento */

export function guardarMuestra(etiqueta) {

    if (!puntosActuales || entrenando) {
        return false;
    }

    muestras[etiqueta].push(
        normalizarPuntos(puntosActuales)
    );

    document.getElementById(
        `cantidad-${etiqueta}`
    ).textContent = muestras[etiqueta].length;

    return true;
}

/* Entrenar el modelo de TensorFlow.js */

export async function entrenarModelo() {

    if (entrenando) return;

    const cantidad = Math.min(
        ...etiquetas.map(etiqueta => muestras[etiqueta].length)
    );

    if (cantidad < 20) {

        estadoModelo.textContent =
            "Captura al menos 20 muestras de cada gesto.";

        return;
    }

    entrenando = true;

    estadoModelo.textContent = "Entrenando modelo...";

    const entradas = [];
    const salidas = [];

    etiquetas.forEach((etiqueta, indice) => {

        muestras[etiqueta].slice(0, cantidad).forEach(muestra => {

            entradas.push(muestra);

            salidas.push(indice);
        });
    });

    const xs = tf.tensor2d(entradas);

    const ys = tf.tidy(() =>
        tf.oneHot(tf.tensor1d(salidas, "int32"), 3)
    );

    const nuevoModelo = tf.sequential();

    nuevoModelo.add(tf.layers.dense({
        inputShape: [63],
        units: 64,
        activation: "relu"
    }));

    nuevoModelo.add(tf.layers.dense({
        units: 32,
        activation: "relu"
    }));

    nuevoModelo.add(tf.layers.dense({
        units: 3,
        activation: "softmax"
    }));

    nuevoModelo.compile({
        optimizer: tf.train.adam(0.001),
        loss: "categoricalCrossentropy",
        metrics: ["accuracy"]
    });

    try {

        await nuevoModelo.fit(xs, ys, {

            epochs: 60,
            batchSize: 16,
            shuffle: true,

            callbacks: {

                onEpochEnd: async (epoca, logs) => {

                    const precision =
                        (logs.acc ?? logs.accuracy ?? 0) * 100;

                    estadoModelo.textContent =
                        `Época ${epoca + 1}/60 | ` +
                        `Precisión: ${precision.toFixed(1)}%`;

                    await tf.nextFrame();
                }
            }
        });

        await nuevoModelo.save(
            "localstorage://smarthome-dormitorio"
        );

        if (modelo) {
            modelo.dispose();
        }

        modelo = nuevoModelo;

        estadoModelo.textContent =
            "Modelo entrenado y guardado correctamente";

    } catch (error) {

        nuevoModelo.dispose();

        estadoModelo.textContent =
            "Error al entrenar: " + error.message;

    } finally {

        xs.dispose();
        ys.dispose();

        entrenando = false;
    }
}

/* Recuperar un modelo guardado */

export async function cargarModelo() {

    try {

        modelo = await tf.loadLayersModel(
            "localstorage://smarthome-dormitorio"
        );

        estadoModelo.textContent =
            "Modelo guardado cargado correctamente";

    } catch {

        estadoModelo.textContent =
            "Sin modelo entrenado. Modo geométrico activo.";
    }
}

/* Clasificación de gestos */

function clasificarGesto(puntos) {

    if (modelo) {

        const prediccion = tf.tidy(() => {

            const entrada = tf.tensor2d([
                normalizarPuntos(puntos)
            ]);

            return Array.from(
                modelo.predict(entrada).dataSync()
            );
        });

        const confianza = Math.max(...prediccion);

        if (confianza < 0.85) {
            return "neutral";
        }

        const indice = prediccion.indexOf(confianza);

        return etiquetas[indice];
    }

    return detectarPulgar(puntos);
}

/* Reconocimiento geométrico antes de entrenar */

function distancia(a, b) {

    return Math.hypot(
        a.x - b.x,
        a.y - b.y,
        a.z - b.z
    );
}

function dedoExtendido(puntos, punta, articulacion) {

    return distancia(puntos[punta], puntos[0]) >
        distancia(puntos[articulacion], puntos[0]) * 1.15;
}

function detectarPulgar(puntos) {

    const dedosCerrados = [
        [8, 6],
        [12, 10],
        [16, 14],
        [20, 18]
    ].every(([punta, articulacion]) =>
        !dedoExtendido(puntos, punta, articulacion)
    );

    const diferenciaY = puntos[4].y - puntos[2].y;

    const diferenciaX = puntos[4].x - puntos[2].x;

    const escala = distancia(puntos[0], puntos[9]);

    if (
        dedosCerrados &&
        Math.abs(diferenciaY) > escala * 0.4 &&
        Math.abs(diferenciaY) > Math.abs(diferenciaX) * 1.2
    ) {

        return diferenciaY < 0 ? "arriba" : "abajo";
    }

    return "neutral";
}

/* Confirmar un gesto durante varios fotogramas */

function confirmarGesto(gesto) {

    const nombres = {
        arriba: "Pulgar arriba",
        abajo: "Pulgar abajo",
        neutral: "Posición neutral"
    };

    gestoTexto.textContent = nombres[gesto];

    if (gesto === gestoAnterior) {

        repeticiones++;

    } else {

        gestoAnterior = gesto;

        repeticiones = 1;
    }

    const ahora = performance.now();

    if (
        repeticiones < 8 ||
        ahora - ultimoGesto < 1500 ||
        ahora - ultimoMovimiento < 1200
    ) {
        return;
    }

    if (gesto === "arriba") {

        procesar("VENTILADOR_ON", "Pulgar arriba");

        ultimoGesto = ahora;

    } else if (gesto === "abajo") {

        procesar("VENTILADOR_OFF", "Pulgar abajo");

        ultimoGesto = ahora;
    }
}

/* Movimiento horizontal de la mano */

function detectarMovimiento(puntos) {

    const ahora = performance.now();

    const manoAbierta = [
        [8, 6],
        [12, 10],
        [16, 14],
        [20, 18]
    ].every(([punta, articulacion]) =>
        dedoExtendido(puntos, punta, articulacion)
    );

    if (!manoAbierta) {

        posiciones = [];

        return false;
    }

    // Coordenada invertida porque la cámara está reflejada.

    const x = 1 - puntos[9].x;

    posiciones.push({
        x,
        y: puntos[9].y,
        tiempo: ahora
    });

    posiciones = posiciones.filter(
        posicion => ahora - posicion.tiempo < 500
    );

    if (
        posiciones.length < 5 ||
        ahora - ultimoMovimiento < 1400
    ) {
        return false;
    }

    const primera = posiciones[0];
    const ultima = posiciones[posiciones.length - 1];

    const desplazamiento = ultima.x - primera.x;

    const vertical = ultima.y - primera.y;

    if (
        Math.abs(desplazamiento) > 0.20 &&
        Math.abs(vertical) < 0.13
    ) {

        if (desplazamiento > 0) {

            gestoTexto.textContent = "Mano a la derecha";

            procesar(
                "CORTINAS_ABRIR",
                "Movimiento a la derecha"
            );

        } else {

            gestoTexto.textContent = "Mano a la izquierda";

            procesar(
                "CORTINAS_CERRAR",
                "Movimiento a la izquierda"
            );
        }

        ultimoMovimiento = ahora;

        posiciones = [];

        return true;
    }

    return false;
}

/* Desactivar cámara */

export async function detenerGestos() {

    activo = false;

    if (camara) {
        await camara.stop();
    }

    if (manos) {
        await manos.close();
    }

    puntosActuales = null;
    posiciones = [];
    gestoAnterior = "";
    repeticiones = 0;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    estadoCamara.textContent = "Cámara desactivada";

    gestoTexto.textContent = "Ninguno";
}
