
/* ==========================================
   SMARTHOME IA - COCINA VIRTUAL
   CONTROL DE DISPOSITIVOS Y ANIMACIONES
========================================== */

const kitchenDevices = {
    light: false,
    microwave: false,
    door: false
};

// Elementos de la escena
const kitchenScene = document.getElementById("kitchenScene");
const sceneMicrowave = document.getElementById("sceneMicrowave");
const sceneDoor = document.getElementById("sceneDoor");
const microwaveDisplay = document.getElementById("microwaveDisplay");

const historyList = document.getElementById("historyList");

// Configuracion de dispositivos
const deviceConfig = {
    light: {
        stateId: "lightState",
        onText: "Encendida",
        offText: "Apagada",
        buttonOn: "Apagar luz",
        buttonOff: "Encender luz",
        icon: "💡"
    },

    microwave: {
        stateId: "microwaveState",
        onText: "Activo",
        offText: "Inactivo",
        buttonOn: "Desactivar microondas",
        buttonOff: "Activar microondas",
        icon: "🍽️"
    },

    door: {
        stateId: "doorState",
        onText: "Abierta",
        offText: "Cerrada",
        buttonOn: "Cerrar puerta",
        buttonOff: "Abrir puerta",
        icon: "🚪"
    }
};

// Actualizar la escena virtual
function updateKitchenScene() {

    // Iluminacion general
    kitchenScene.classList.toggle(
        "lights-on",
        kitchenDevices.light
    );

    // Microondas girando
    sceneMicrowave.classList.toggle(
        "microwave-running",
        kitchenDevices.microwave
    );

    // Mostrar el estado en la pantalla del microondas
    microwaveDisplay.textContent = kitchenDevices.microwave
        ? "ON"
        : "00:00";

    // Animacion de apertura de puerta
    kitchenScene.classList.toggle(
        "door-open",
        kitchenDevices.door
    );
}

// Actualizar las tarjetas de dispositivos
function updateKitchenDevice(name) {

    const card = document.querySelector(
        `[data-device="${name}"]`
    );

    const config = deviceConfig[name];

    if (!card || !config) return;

    const active = kitchenDevices[name];

    const stateElement = document.getElementById(config.stateId);
    const button = card.querySelector(".device-button");

    card.classList.toggle("is-active", active);

    stateElement.textContent = active
        ? config.onText
        : config.offText;

    button.textContent = active
        ? config.buttonOn
        : config.buttonOff;
}

// Registrar acciones en el historial
function addKitchenHistory(message, icon = "⚙️", source = "Sistema") {

    const empty = historyList.querySelector(".empty-history");

    if (empty) {
        empty.remove();
    }

    const entry = document.createElement("div");
    entry.className = "history-entry";

    const symbol = document.createElement("span");
    symbol.className = "history-symbol";
    symbol.textContent = icon;

    const messageElement = document.createElement("div");
    messageElement.className = "history-message";
    messageElement.textContent = message;

    const time = document.createElement("time");
    time.className = "history-time";

    time.textContent = new Date().toLocaleTimeString("es-PE", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
    });

    entry.append(symbol, messageElement, time);

    historyList.prepend(entry);

    // Conservar las ocho acciones mas recientes
    while (historyList.children.length > 8) {
        historyList.lastElementChild.remove();
    }

    console.log("Accion registrada:", message, source);
}

// Cambiar el estado de un dispositivo
function setKitchenDevice(name, active, source = "Control manual") {

    if (!Object.prototype.hasOwnProperty.call(kitchenDevices, name)) {
        console.warn("Dispositivo no reconocido:", name);
        return;
    }

    const newState = Boolean(active);

    // Evitar registrar dos veces el mismo cambio
    if (kitchenDevices[name] === newState) {
        return;
    }

    kitchenDevices[name] = newState;

    // Actualizar tarjeta y escena
    updateKitchenDevice(name);
    updateKitchenScene();

    const messages = {
        light: newState
            ? "Iluminacion encendida"
            : "Iluminacion apagada",

        microwave: newState
            ? "Microondas activado"
            : "Microondas desactivado",

        door: newState
            ? "Puerta abierta"
            : "Puerta cerrada"
    };

    const icon = deviceConfig[name].icon;

    // Guardar en historial
    addKitchenHistory(
        messages[name],
        icon,
        source
    );
}

// Procesar comandos procedentes de los gestos y audio
function executeKitchenCommand(command, source = "Sistema inteligente") {

    const commands = {
        "light-on": ["light", true],
        "light-off": ["light", false],

        "microwave-on": ["microwave", true],
        "microwave-off": ["microwave", false],

        "door-open": ["door", true],
        "door-close": ["door", false]
    };

    const action = commands[command];

    if (!action) {
        console.warn("Comando desconocido:", command);
        return;
    }

    setKitchenDevice(
        action[0],
        action[1],
        source
    );
}

// BOTONES MANUALES

document.getElementById("lightToggle").addEventListener("click", () => {

    setKitchenDevice(
        "light",
        !kitchenDevices.light,
        "Control manual"
    );

});

document.getElementById("microwaveToggle").addEventListener("click", () => {

    setKitchenDevice(
        "microwave",
        !kitchenDevices.microwave,
        "Control manual"
    );

});

document.getElementById("doorToggle").addEventListener("click", () => {

    setKitchenDevice(
        "door",
        !kitchenDevices.door,
        "Control manual"
    );

});

// Compartir funciones con MediaPipe y Web Audio API
window.CocinaApp = {
    setDevice: setKitchenDevice,
    executeCommand: executeKitchenCommand,
    addHistory: addKitchenHistory,

    getDevices: () => ({ ...kitchenDevices })
};

// Inicializar los dispositivos
Object.keys(kitchenDevices).forEach(updateKitchenDevice);

updateKitchenScene();

console.log("SmartHome IA: cocina virtual iniciada correctamente.");
