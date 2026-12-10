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

let musicaCtx = null;
let masterMusicaGain = null;
let musicaIntervalo = null;
let pasoActual = 0;

function tocarNotaOcarina(tiempo, frecuencia, duracionSeg) {
  const oscPrincipal = musicaCtx.createOscillator();
  const oscArmonico = musicaCtx.createOscillator();
  const vibratoOsc = musicaCtx.createOscillator();
  const vibratoGain = musicaCtx.createGain();
  const filtro = musicaCtx.createBiquadFilter();
  const gain = musicaCtx.createGain();

  oscPrincipal.type = "sine";
  oscPrincipal.frequency.setValueAtTime(frecuencia, tiempo);

  oscArmonico.type = "triangle";
  oscArmonico.frequency.setValueAtTime(frecuencia, tiempo);

  vibratoOsc.type = "sine";
  vibratoOsc.frequency.setValueAtTime(5.4, tiempo);
  vibratoGain.gain.setValueAtTime(0, tiempo);
  vibratoGain.gain.linearRampToValueAtTime(5.5, tiempo + Math.min(0.35, duracionSeg * 0.6));

  vibratoOsc.connect(vibratoGain);
  vibratoGain.connect(oscPrincipal.frequency);
  vibratoGain.connect(oscArmonico.frequency);

  filtro.type = "lowpass";
  filtro.frequency.setValueAtTime(2100, tiempo);

  const gainArmonico = musicaCtx.createGain();
  gainArmonico.gain.setValueAtTime(0.18, tiempo);

  gain.gain.setValueAtTime(0.001, tiempo);
  gain.gain.linearRampToValueAtTime(0.42, tiempo + 0.065);
  gain.gain.setValueAtTime(0.38, tiempo + Math.max(0.08, duracionSeg - 0.09));
  gain.gain.exponentialRampToValueAtTime(0.001, tiempo + duracionSeg + 0.04);

  oscPrincipal.connect(filtro);
  oscArmonico.connect(gainArmonico);
  gainArmonico.connect(filtro);
  filtro.connect(gain);
  gain.connect(masterMusicaGain);

  oscPrincipal.start(tiempo);
  oscArmonico.start(tiempo);
  vibratoOsc.start(tiempo);

  oscPrincipal.stop(tiempo + duracionSeg + 0.05);
  oscArmonico.stop(tiempo + duracionSeg + 0.05);
  vibratoOsc.stop(tiempo + duracionSeg + 0.05);
}

function tocarArpaAcompanamiento(tiempo, frecuencia) {
  const osc = musicaCtx.createOscillator();
  const filtro = musicaCtx.createBiquadFilter();
  const gain = musicaCtx.createGain();

  osc.type = "triangle";
  osc.frequency.setValueAtTime(frecuencia, tiempo);

  filtro.type = "lowpass";
  filtro.frequency.setValueAtTime(950, tiempo);

  gain.gain.setValueAtTime(0.001, tiempo);
  gain.gain.linearRampToValueAtTime(0.18, tiempo + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.001, tiempo + 0.85);

  osc.connect(filtro);
  filtro.connect(gain);
  gain.connect(masterMusicaGain);

  osc.start(tiempo);
  osc.stop(tiempo + 0.88);
}

function iniciarSonidoAlarma() {
  detenerSonidoAlarma();
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!musicaCtx) {
      musicaCtx = new AudioContextClass();
    }
    if (musicaCtx.state === "suspended") {
      musicaCtx.resume();
    }

    masterMusicaGain = musicaCtx.createGain();
    masterMusicaGain.gain.setValueAtTime(0.55, musicaCtx.currentTime);
    masterMusicaGain.connect(musicaCtx.destination);

    const pasoMs = 245;
    const pasoSeg = pasoMs / 1000;

    const partituraTapion = [
      [880.00, 2, 146.83], [0, 0, 0],
      [1174.66, 3, 220.00], [0, 0, 0], [0, 0, 0],
      [1046.50, 1, 293.66],
      [932.33, 2, 116.54], [0, 0, 0],
      [880.00, 2, 174.61], [0, 0, 0],

      [783.99, 4, 196.00], [0, 0, 0], [0, 0, 293.66], [0, 0, 0],
      [880.00, 4, 220.00], [0, 0, 0], [0, 0, 329.63], [0, 0, 0],

      [698.46, 3, 174.61], [0, 0, 0], [0, 0, 220.00],
      [783.99, 1, 261.63],
      [880.00, 2, 196.00], [0, 0, 0],
      [783.99, 2, 233.08], [0, 0, 0],

      [659.25, 6, 220.00], [0, 0, 0], [0, 0, 261.63], [0, 0, 0], [0, 0, 329.63], [0, 0, 0],
      [0, 0, 220.00], [0, 0, 0],

      [880.00, 2, 146.83], [0, 0, 0],
      [1174.66, 3, 220.00], [0, 0, 0], [0, 0, 0],
      [1046.50, 1, 293.66],
      [932.33, 2, 116.54], [0, 0, 0],
      [880.00, 2, 174.61], [0, 0, 0],

      [783.99, 4, 196.00], [0, 0, 0], [0, 0, 293.66], [0, 0, 0],
      [880.00, 2, 220.00], [0, 0, 0],
      [1046.50, 2, 261.63], [0, 0, 0],

      [932.33, 3, 116.54], [0, 0, 0], [0, 0, 174.61],
      [880.00, 1, 233.08],
      [783.99, 2, 196.00], [0, 0, 0],
      [698.46, 2, 174.61], [0, 0, 0],

      [659.25, 3, 220.00], [0, 0, 0], [0, 0, 0],
      [587.33, 5, 146.83], [0, 0, 0], [0, 0, 220.00], [0, 0, 293.66], [0, 0, 0],

      [698.46, 2, 174.61], [0, 0, 0],
      [783.99, 2, 261.63], [0, 0, 0],
      [880.00, 4, 146.83], [0, 0, 0], [0, 0, 220.00], [0, 0, 0],

      [783.99, 2, 196.00], [0, 0, 0],
      [880.00, 2, 293.66], [0, 0, 0],
      [932.33, 4, 116.54], [0, 0, 0], [0, 0, 174.61], [0, 0, 0],

      [880.00, 2, 174.61], [0, 0, 0],
      [932.33, 2, 233.08], [0, 0, 0],
      [1046.50, 2, 130.81], [0, 0, 0],
      [1174.66, 2, 196.00], [0, 0, 0],

      [1046.50, 6, 130.81], [0, 0, 0], [0, 0, 196.00], [0, 0, 0], [0, 0, 261.63], [0, 0, 0],
      [880.00, 2, 220.00], [0, 0, 0],

      [932.33, 2, 116.54], [0, 0, 0],
      [880.00, 2, 174.61], [0, 0, 0],
      [783.99, 2, 196.00], [0, 0, 0],
      [698.46, 2, 233.08], [0, 0, 0],

      [783.99, 4, 196.00], [0, 0, 0], [0, 0, 293.66], [0, 0, 0],
      [880.00, 4, 220.00], [0, 0, 0], [0, 0, 329.63], [0, 0, 0],

      [698.46, 2, 174.61], [0, 0, 0],
      [659.25, 2, 220.00], [0, 0, 0],
      [587.33, 6, 146.83], [0, 0, 0], [0, 0, 220.00], [0, 0, 293.66], [0, 0, 0], [0, 0, 0]
    ];

    pasoActual = 0;

    const tocarPaso = () => {
      if (!musicaCtx || !masterMusicaGain) return;
      const t = musicaCtx.currentTime + 0.015;
      const [freqOcarina, duracionPasos, freqArpa] = partituraTapion[pasoActual % partituraTapion.length];

      if (freqOcarina > 0 && duracionPasos > 0) {
        tocarNotaOcarina(t, freqOcarina, duracionPasos * pasoSeg);
      }
      if (freqArpa > 0) {
        tocarArpaAcompanamiento(t, freqArpa);
      }

      pasoActual++;
    };

    tocarPaso();
    musicaIntervalo = setInterval(tocarPaso, pasoMs);
  } catch (err) {
    console.error(err);
  }
}

function detenerSonidoAlarma() {
  if (musicaIntervalo) {
    clearInterval(musicaIntervalo);
    musicaIntervalo = null;
  }
  if (masterMusicaGain) {
    try {
      masterMusicaGain.gain.setValueAtTime(0, musicaCtx.currentTime);
      masterMusicaGain.disconnect();
    } catch (e) {}
    masterMusicaGain = null;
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
  if (musicaCtx && musicaCtx.state === "suspended") {
    musicaCtx.resume();
  }
}, { once: true });

window.addEventListener("beforeunload", detenerSonidoAlarma);

window.addEventListener("DOMContentLoaded", () => {
  iniciarCamaraAutomatica();
  iniciarMicrofonoAutomatico();
});