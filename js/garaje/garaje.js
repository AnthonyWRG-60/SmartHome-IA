const estadoGaraje = {
  reflector: false,
  portonAbierto: false,
  alarmaActiva: false
};

const escenaGaraje = document.getElementById("escenaGaraje");
const portonVisual = document.getElementById("portonVisual");
const textoPorton = document.getElementById("textoPorton");
const estadoGeneral = document.getElementById("estadoGeneral");

const badgeReflector = document.getElementById("badgeReflector");
const badgePorton = document.getElementById("badgePorton");
const badgeAlarma = document.getElementById("badgeAlarma");

const pillCamara = document.getElementById("pillCamara");
const pillMicrofono = document.getElementById("pillMicrofono");
const listaHistorial = document.getElementById("listaHistorial");

let sirenaCtx = null;
let sirenaOsc = null;
let sirenaGain = null;
let sirenaIntervalo = null;

function iniciarSonidoAlarma() {
  detenerSonidoAlarma();
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!sirenaCtx) {
      sirenaCtx = new AudioContextClass();
    }
    if (sirenaCtx.state === "suspended") {
      sirenaCtx.resume();
    }

    sirenaOsc = sirenaCtx.createOscillator();
    const filtro = sirenaCtx.createBiquadFilter();
    sirenaGain = sirenaCtx.createGain();

    sirenaOsc.type = "sawtooth";
    sirenaOsc.frequency.setValueAtTime(680, sirenaCtx.currentTime);

    filtro.type = "lowpass";
    filtro.frequency.setValueAtTime(2200, sirenaCtx.currentTime);

    sirenaGain.gain.setValueAtTime(0.001, sirenaCtx.currentTime);
    sirenaGain.gain.exponentialRampToValueAtTime(0.18, sirenaCtx.currentTime + 0.08);

    sirenaOsc.connect(filtro);
    filtro.connect(sirenaGain);
    sirenaGain.connect(sirenaCtx.destination);

    sirenaOsc.start();

    let subiendo = true;
    const modularSirena = () => {
      if (!sirenaCtx || !sirenaOsc) return;
      const ahora = sirenaCtx.currentTime;
      sirenaOsc.frequency.cancelScheduledValues(ahora);
      sirenaOsc.frequency.setValueAtTime(sirenaOsc.frequency.value, ahora);
      if (subiendo) {
        sirenaOsc.frequency.exponentialRampToValueAtTime(1380, ahora + 0.42);
      } else {
        sirenaOsc.frequency.exponentialRampToValueAtTime(660, ahora + 0.42);
      }
      subiendo = !subiendo;
    };

    modularSirena();
    sirenaIntervalo = setInterval(modularSirena, 430);
  } catch (err) {
    console.error(err);
  }
}

function detenerSonidoAlarma() {
  if (sirenaIntervalo) {
    clearInterval(sirenaIntervalo);
    sirenaIntervalo = null;
  }
  if (sirenaOsc) {
    try {
      sirenaOsc.stop();
      sirenaOsc.disconnect();
    } catch (e) {}
    sirenaOsc = null;
  }
  if (sirenaGain) {
    try {
      sirenaGain.disconnect();
    } catch (e) {}
    sirenaGain = null;
  }
}

function controlarReflector(encender, origen = "Sistema") {
  if (estadoGaraje.reflector === encender) return;
  estadoGaraje.reflector = encender;

  escenaGaraje.classList.toggle("light-on", encender);
  badgeReflector.textContent = encender ? "ENCENDIDO" : "APAGADO";
  badgeReflector.className = `device-badge ${encender ? "on" : "off"}`;

  registrarHistorial(`💡 Reflector ${encender ? "encendido" : "apagado"} (${origen})`);
  actualizarEstadoGeneral();
}

function controlarPorton(abrir, origen = "Sistema") {
  if (estadoGaraje.portonAbierto === abrir) return;
  estadoGaraje.portonAbierto = abrir;

  portonVisual.classList.toggle("open", abrir);
  textoPorton.textContent = abrir ? "ABIERTO" : "CERRADO";
  badgePorton.textContent = abrir ? "ABIERTO" : "CERRADO";
  badgePorton.className = `device-badge ${abrir ? "on" : "off"}`;

  registrarHistorial(`🚪 Portón ${abrir ? "abierto" : "cerrado"} (${origen})`);
  actualizarEstadoGeneral();
}

function controlarAlarma(activar, origen = "Sistema") {
  if (estadoGaraje.alarmaActiva === activar) return;
  estadoGaraje.alarmaActiva = activar;

  escenaGaraje.classList.toggle("alarm-on", activar);
  badgeAlarma.textContent = activar ? "ACTIVADA" : "DESACTIVADA";
  badgeAlarma.className = `device-badge ${activar ? "alert" : "off"}`;

  if (activar) {
    iniciarSonidoAlarma();
  } else {
    detenerSonidoAlarma();
  }

  registrarHistorial(`🚨 Alarma ${activar ? "activada" : "desactivada"} (${origen})`);
  actualizarEstadoGeneral();
}

function actualizarEstadoGeneral() {
  if (estadoGaraje.alarmaActiva) {
    estadoGeneral.textContent = "⚠️ Alarma activa";
  } else if (estadoGaraje.portonAbierto) {
    estadoGeneral.textContent = "🚗 Portón abierto";
  } else if (estadoGaraje.reflector) {
    estadoGeneral.textContent = "💡 Reflector encendido";
  } else {
    estadoGeneral.textContent = "Garaje asegurado";
  }
}

function registrarHistorial(mensaje) {
  const vacio = listaHistorial.querySelector(".history-empty");
  if (vacio) vacio.remove();

  const hora = new Date().toLocaleTimeString("es-PE", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });

  const item = document.createElement("li");
  item.innerHTML = `<span>${mensaje}</span><span class="history-time">${hora}</span>`;
  listaHistorial.prepend(item);

  while (listaHistorial.children.length > 12) {
    listaHistorial.removeChild(listaHistorial.lastChild);
  }
}

const videoElement = document.getElementById("videoInput");
const canvasElement = document.getElementById("canvasOutput");
const canvasCtx = canvasElement.getContext("2d");
const cameraPlaceholder = document.getElementById("cameraPlaceholder");
const gestoActualLabel = document.getElementById("gestoActual");

let ultimoGestoDetectado = null;
let framesEstables = 0;
let ultimoDisparoGesto = 0;
const FRAMES_REQUERIDOS = 8;
const COOLDOWN_GESTO_MS = 1200;

function distancia2D(p1, p2) {
  return Math.hypot(p1.x - p2.x, p1.y - p2.y);
}

function clasificarGesto(landmarks) {
  const indiceArriba = landmarks[8].y < landmarks[6].y;
  const medioArriba = landmarks[12].y < landmarks[10].y;
  const anularArriba = landmarks[16].y < landmarks[14].y;
  const meniqueArriba = landmarks[20].y < landmarks[18].y;

  const indiceRecto = landmarks[8].y < landmarks[7].y && landmarks[7].y < landmarks[6].y;
  const medioRecto = landmarks[12].y < landmarks[11].y && landmarks[11].y < landmarks[10].y;
  const anularDoblado = landmarks[16].y > landmarks[14].y;
  const meniqueDoblado = landmarks[20].y > landmarks[18].y;

  const tamanoMano = distancia2D(landmarks[0], landmarks[9]);
  const anchoNudillos = distancia2D(landmarks[5], landmarks[9]);
  const distPulgarIndice = distancia2D(landmarks[4], landmarks[8]);
  const distIndiceMedio = distancia2D(landmarks[8], landmarks[12]);

  const sinCruzar = (landmarks[8].x - landmarks[12].x) * (landmarks[5].x - landmarks[9].x) > 0;
  const dedosJuntos = distIndiceMedio <= anchoNudillos * 1.5;

  if (distPulgarIndice < tamanoMano * 0.28 && medioArriba && anularArriba && meniqueArriba) {
    return "OK";
  }

  if (!indiceArriba && !medioArriba && !anularArriba && !meniqueArriba) {
    return "PUNO";
  }

  if (indiceRecto && medioRecto && sinCruzar && dedosJuntos && anularDoblado && meniqueDoblado) {
    return "DOS_DEDOS_JUNTOS";
  }

  if (indiceArriba && medioArriba && anularArriba && meniqueArriba) {
    return "MANO_ABIERTA";
  }

  return "NINGUNO";
}

function procesarComandoGesto(gesto) {
  const ahora = Date.now();
  if (ahora - ultimoDisparoGesto < COOLDOWN_GESTO_MS) return;

  switch (gesto) {
    case "PUNO":
      controlarPorton(true, "Gesto: Puño cerrado");
      ultimoDisparoGesto = ahora;
      break;
    case "MANO_ABIERTA":
      controlarPorton(false, "Gesto: Mano abierta");
      ultimoDisparoGesto = ahora;
      break;
    case "DOS_DEDOS_JUNTOS":
      controlarAlarma(true, "Gesto: Dos dedos juntos");
      ultimoDisparoGesto = ahora;
      break;
    case "OK":
      controlarAlarma(false, "Gesto: OK");
      ultimoDisparoGesto = ahora;
      break;
  }
}

function onHandResults(results) {
  canvasCtx.save();
  canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
  canvasCtx.drawImage(results.image, 0, 0, canvasElement.width, canvasElement.height);

  if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
    const landmarks = results.multiHandLandmarks[0];

    drawConnectors(canvasCtx, landmarks, HAND_CONNECTIONS, {
      color: "#38bdf8",
      lineWidth: 3
    });
    drawLandmarks(canvasCtx, landmarks, {
      color: "#f1f5f9",
      lineWidth: 1,
      radius: 3
    });

    const gesto = clasificarGesto(landmarks);
    const etiquetas = {
      PUNO: "✊ Puño cerrado (Abrir portón)",
      MANO_ABIERTA: "🖐️ Mano abierta (Cerrar portón)",
      DOS_DEDOS_JUNTOS: "✌️ Dos dedos juntos (Activar alarma)",
      OK: "👌 Gesto OK (Desactivar alarma)",
      NINGUNO: "Mano detectada"
    };

    gestoActualLabel.textContent = etiquetas[gesto];

    if (gesto !== "NINGUNO" && gesto === ultimoGestoDetectado) {
      framesEstables++;
      if (framesEstables >= FRAMES_REQUERIDOS) {
        procesarComandoGesto(gesto);
        framesEstables = 0;
      }
    } else {
      ultimoGestoDetectado = gesto;
      framesEstables = 1;
    }
  } else {
    gestoActualLabel.textContent = "Sin mano";
    ultimoGestoDetectado = null;
    framesEstables = 0;
  }

  canvasCtx.restore();
}

async function iniciarCamaraAutomatica() {
  try {
    const hands = new Hands({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
    });

    hands.setOptions({
      maxNumHands: 1,
      modelComplexity: 1,
      minDetectionConfidence: 0.7,
      minTrackingConfidence: 0.65
    });

    hands.onResults(onHandResults);

    const cameraInstance = new Camera(videoElement, {
      onFrame: async () => {
        await hands.send({ image: videoElement });
      },
      width: 480,
      height: 320
    });

    await cameraInstance.start();
    cameraPlaceholder.style.display = "none";
    pillCamara.textContent = "● Cámara";
    pillCamara.classList.add("online");
    registrarHistorial("📷 Cámara iniciada automáticamente");
  } catch (err) {
    cameraPlaceholder.textContent = "Permite el acceso a la cámara y recarga la página";
    pillCamara.textContent = "● Cámara bloqueada";
    pillCamara.classList.add("error");
    console.error(err);
  }
}

const barraAudio = document.getElementById("barraAudio");
const estadoAudio = document.getElementById("estadoAudio");
const sliderSensibilidad = document.getElementById("sensibilidadAudio");
const valorSensibilidad = document.getElementById("valorSensibilidad");

let audioCtx = null;
let analyser = null;
let microfonoActivo = false;

let sensibilidad = Number(sliderSensibilidad.value);
let ultimoPicoTiempo = 0;
let contadorAplausos = 0;
let temporizadorAplauso = null;
let ruidoBase = 4;

const REBOTE_APLAUSO_MS = 230;
const VENTANA_DOBLE_MS = 700;

sliderSensibilidad.addEventListener("input", (e) => {
  sensibilidad = Number(e.target.value);
  valorSensibilidad.textContent = sensibilidad;
});

function analizarAudio() {
  if (!microfonoActivo) return;

  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume();
  }

  const buffer = new Uint8Array(analyser.fftSize);
  analyser.getByteTimeDomainData(buffer);

  let pico = 0;
  for (let i = 0; i < buffer.length; i++) {
    const desviacion = Math.abs(buffer[i] - 128);
    if (desviacion > pico) pico = desviacion;
  }

  const nivelNormalizado = Math.min(100, Math.round((pico / 128) * 100));
  barraAudio.style.width = `${nivelNormalizado}%`;

  const umbralDisparo = Math.max(12, 100 - sensibilidad);
  const ahora = Date.now();

  if (
    nivelNormalizado >= umbralDisparo &&
    nivelNormalizado > ruidoBase + 8 &&
    ahora - ultimoPicoTiempo > REBOTE_APLAUSO_MS
  ) {
    ultimoPicoTiempo = ahora;
    contadorAplausos++;
    estadoAudio.textContent = `👏 Aplauso (${contadorAplausos})`;

    clearTimeout(temporizadorAplauso);
    temporizadorAplauso = setTimeout(() => {
      if (contadorAplausos === 1) {
        controlarReflector(true, "Audio: 1 aplauso");
        estadoAudio.textContent = "💡 1 aplauso detectado";
      } else if (contadorAplausos >= 2) {
        controlarReflector(false, "Audio: 2 aplausos");
        estadoAudio.textContent = "🌑 2 aplausos detectados";
      }
      contadorAplausos = 0;
      setTimeout(() => {
        if (microfonoActivo) estadoAudio.textContent = "Escuchando aplausos...";
      }, 1200);
    }, VENTANA_DOBLE_MS);
  } else {
    ruidoBase = ruidoBase * 0.92 + nivelNormalizado * 0.08;
  }

  requestAnimationFrame(analizarAudio);
}

async function iniciarMicrofonoAutomatico() {
  try {
    const micStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: true
      }
    });

    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") {
      await audioCtx.resume();
    }

    const source = audioCtx.createMediaStreamSource(micStream);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.15;
    source.connect(analyser);

    microfonoActivo = true;
    ruidoBase = 4;
    estadoAudio.textContent = "Escuchando aplausos...";
    pillMicrofono.textContent = "● Micrófono";
    pillMicrofono.classList.add("online");
    registrarHistorial("🎤 Detector de aplausos activo automáticamente");
    analizarAudio();
  } catch (err) {
    estadoAudio.textContent = "Sin permiso";
    pillMicrofono.textContent = "● Micrófono bloqueado";
    pillMicrofono.classList.add("error");
    console.error(err);
  }
}

document.addEventListener("pointerdown", () => {
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  if (sirenaCtx && sirenaCtx.state === "suspended") {
    sirenaCtx.resume();
  }
}, { once: true });

window.addEventListener("beforeunload", detenerSonidoAlarma);

window.addEventListener("DOMContentLoaded", () => {
  iniciarCamaraAutomatica();
  iniciarMicrofonoAutomatico();
});